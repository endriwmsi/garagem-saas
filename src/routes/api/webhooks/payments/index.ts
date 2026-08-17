import { createFileRoute } from "@tanstack/react-router";
import { and, eq } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { db, schema } from "#/core/db";
import { addCycleInterval } from "#/domain/assinaturas/server/cycle";
import { processCommission } from "#/domain/comissoes/server/process-commission";
import { reverseCommissionsForServiceRequest } from "#/domain/comissoes/server/reverse-commission";
import { getActiveGatewayClient } from "#/domain/gateways/lib/get-active-gateway-client";

/**
 * Confirmação de pagamento de solicitação(ões) (seção 7) — uma cobrança PIX
 * pode cobrir várias `service_request` de uma vez ("pagar selecionadas"),
 * por isso marca todas as que apontam pra esse `pix_charge.id` e ainda não
 * estão pagas, processando comissão uma a uma.
 */
async function handleServiceRequestsPayment(
	pixChargeId: string,
): Promise<void> {
	const requests = await db
		.select({ id: schema.serviceRequest.id })
		.from(schema.serviceRequest)
		.where(
			and(
				eq(schema.serviceRequest.pixChargeId, pixChargeId),
				eq(schema.serviceRequest.paid, false),
			),
		);

	for (const request of requests) {
		await db
			.update(schema.serviceRequest)
			.set({ paid: true, paidAt: new Date(), paymentStatus: "confirmed" })
			.where(eq(schema.serviceRequest.id, request.id));

		await processCommission(request.id);
	}
}

/**
 * Confirmação da cobrança avulsa de uma assinatura (ver
 * `activate-subscription.ts`) — ativa a assinatura e abre o período do
 * plano a partir de agora. Assinatura é renovação manual por ciclo, sem
 * recorrência automática (ver comentário em `activate-subscription.ts`).
 */
async function handleSubscriptionUpfrontPayment(
	pixChargeId: string,
): Promise<void> {
	const [subscriptionRow] = await db
		.select()
		.from(schema.subscription)
		.where(eq(schema.subscription.upfrontPixChargeId, pixChargeId))
		.limit(1);

	if (!subscriptionRow) return;

	// `pendingPlanId` é o plano que o member tentou assinar em
	// `activate-subscription.ts` — `planId` só é atualizado aqui, na
	// confirmação. Fallback pro `planId` atual cobre o caso legado de uma
	// subscription criada antes desse campo existir.
	const targetPlanId = subscriptionRow.pendingPlanId ?? subscriptionRow.planId;
	const [targetPlan] = await db
		.select()
		.from(schema.plan)
		.where(eq(schema.plan.id, targetPlanId))
		.limit(1);

	if (!targetPlan) return;

	const currentPeriodStart = new Date();
	const currentPeriodEnd = addCycleInterval(
		currentPeriodStart,
		targetPlan.cycle,
	);

	await db
		.update(schema.subscription)
		.set({
			planId: targetPlan.id,
			pendingPlanId: null,
			status: "active",
			currentPeriodStart,
			currentPeriodEnd,
			startDate: subscriptionRow.startDate ?? currentPeriodStart,
		})
		.where(eq(schema.subscription.id, subscriptionRow.id));

	await db
		.delete(schema.subscriptionNotice)
		.where(eq(schema.subscriptionNotice.subscriptionId, subscriptionRow.id));
}

async function handlePixChargeConfirmation(
	correlationID: string,
): Promise<void> {
	const [pixCharge] = await db
		.select()
		.from(schema.pixCharge)
		.where(eq(schema.pixCharge.id, correlationID))
		.limit(1);

	if (!pixCharge || pixCharge.status === "confirmed") return;

	await db
		.update(schema.pixCharge)
		.set({ status: "confirmed", confirmedAt: new Date() })
		.where(eq(schema.pixCharge.id, pixCharge.id));

	await handleServiceRequestsPayment(pixCharge.id);
	await handleSubscriptionUpfrontPayment(pixCharge.id);
}

/**
 * Cancela a assinatura cuja cobrança avulsa foi estornada — mesmo
 * mecanismo de `cancel-subscription.ts` (só marca `canceled`, não mexe em
 * `currentPeriodEnd`; ver comentário lá sobre não cortar acesso do período
 * já pago na hora).
 */
async function handleSubscriptionRefund(pixChargeId: string): Promise<void> {
	const [subscriptionRow] = await db
		.select()
		.from(schema.subscription)
		.where(eq(schema.subscription.upfrontPixChargeId, pixChargeId))
		.limit(1);

	if (!subscriptionRow || subscriptionRow.status === "canceled") return;

	await db
		.update(schema.subscription)
		.set({ status: "canceled", canceledAt: new Date(), pendingPlanId: null })
		.where(eq(schema.subscription.id, subscriptionRow.id));
}

/**
 * Estorno TOTAL confirmado pelo gateway — marca a cobrança e as
 * solicitações vinculadas como estornadas, cancela assinatura vinculada (se
 * for o caso) e reverte a comissão de rede ainda não sacada
 * (`reverse-commission.ts`). Idempotente: só age se `pixCharge.status`
 * ainda estiver `confirmed` (webhook duplicado cai no early-return).
 */
async function handlePixChargeRefund(correlationID: string): Promise<void> {
	const [pixCharge] = await db
		.select()
		.from(schema.pixCharge)
		.where(eq(schema.pixCharge.id, correlationID))
		.limit(1);

	if (!pixCharge || pixCharge.status !== "confirmed") return;

	await db
		.update(schema.pixCharge)
		.set({ status: "refunded" })
		.where(eq(schema.pixCharge.id, pixCharge.id));

	const requests = await db
		.select({ id: schema.serviceRequest.id })
		.from(schema.serviceRequest)
		.where(eq(schema.serviceRequest.pixChargeId, pixCharge.id));

	const manualReviewCommissionIds: string[] = [];
	for (const request of requests) {
		await db
			.update(schema.serviceRequest)
			.set({ paymentStatus: "refunded" })
			.where(eq(schema.serviceRequest.id, request.id));

		const { needsManualReviewIds } = await reverseCommissionsForServiceRequest(
			request.id,
		);
		manualReviewCommissionIds.push(...needsManualReviewIds);
	}

	await handleSubscriptionRefund(pixCharge.id);

	await logAudit({
		userId: null,
		action: "webhooks:payment_refunded",
		resource: "pix_charge",
		resourceId: pixCharge.id,
		metadata: {
			serviceRequestIds: requests.map((r) => r.id),
			manualReviewCommissionIds,
		},
	});
}

/**
 * Estorno PARCIAL — não dá pra saber que fração da comissão corresponde ao
 * valor devolvido, então não mexe em `pix_charge`/`service_request`/
 * comissão automaticamente, só registra pra um humano do financeiro
 * avaliar caso a caso.
 */
async function handlePixChargePartialRefund(
	correlationID: string,
): Promise<void> {
	await logAudit({
		userId: null,
		action: "webhooks:payment_partially_refunded",
		resource: "pix_charge",
		resourceId: correlationID,
		metadata: { note: "Estorno parcial — revisão manual necessária." },
	});
}

/**
 * Webhook único de confirmação/estorno de pagamento PIX — cobre cobrança de
 * solicitações/envios (seção 7), assinatura (ver
 * `activate-subscription.ts`) e reembolso (`handlePixChargeRefund`/
 * `handlePixChargePartialRefund`), qualquer que seja o gateway ativo no
 * momento (ver `payment_gateway_config`). Verificação e parsing do payload
 * são delegados ao client do provider ativo (`PaymentGatewayClient` — Woovi
 * usa header `X-Webhook-Secret`, Asaas usa `asaas-access-token`, cada um
 * cadastrado com o mesmo `webhookSecret` gerado na tela `/integracoes`).
 * Se nenhum gateway estiver ativo (contratante trocando de provider), a
 * request é ignorada com 200 — não há como validar contra nada.
 */
export const Route = createFileRoute("/api/webhooks/payments/")({
	server: {
		handlers: {
			POST: async ({ request }) => {
				let gateway: Awaited<ReturnType<typeof getActiveGatewayClient>>;
				try {
					gateway = await getActiveGatewayClient();
				} catch {
					return new Response(null, { status: 200 });
				}

				const secretHeader =
					request.headers.get("x-webhook-secret") ??
					request.headers.get("asaas-access-token");

				if (!gateway.client.verifyWebhookSecret(secretHeader)) {
					return new Response(null, { status: 401 });
				}

				const body = await request.json();
				const result = await gateway.client.parseWebhookPayload(body);

				// payload não é de confirmação/estorno que a gente trate (ex.: ping
				// de teste disparado ao cadastrar o webhook no painel) — ignora.
				if (!result) {
					return new Response(null, { status: 200 });
				}

				if (result.kind === "confirmed") {
					await handlePixChargeConfirmation(result.pixChargeId);
				} else if (result.kind === "refunded") {
					await handlePixChargeRefund(result.pixChargeId);
				} else {
					await handlePixChargePartialRefund(result.pixChargeId);
				}

				return new Response(null, { status: 200 });
			},
		},
	},
});
