import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { getActiveGatewayClient } from "#/domain/gateways/lib/get-active-gateway-client";

const activateSubscriptionSchema = z.object({ planId: z.string().min(1) });

/**
 * Ativa (ou renova) a assinatura via cobrança PIX avulsa, sem recorrência
 * automática — testamos o Pix Automático (`PIX_RECURRING`) da Woovi e a API
 * não permite adiar a primeira cobrança pro início do próximo ciclo (só
 * aceita dia-do-mês, sempre resolve "logo"), o que dobraria a cobrança do
 * ciclo corrente; nenhum gateway suportado hoje faz recorrência de verdade
 * pra esse caso. Modelo adotado: paga agora, acesso pelo período do plano
 * (`plan.cycle`), paga de novo o valor cheio no vencimento — sem cron
 * gerando cobrança, o member que reativa clicando de novo. Fica `pending`
 * até o webhook confirmar (`api/webhooks/payments`) e virar `active`.
 * Reaproveita a linha local `subscription` (única por member) trocando de
 * plano se já havia uma.
 */
export const activateSubscription = createServerFn({ method: "POST" })
	.middleware([authMiddleware])
	.validator(activateSubscriptionSchema)
	.handler(async ({ data, context }) => {
		if (context.user.accountType !== "member") {
			throw new Error("Apenas members assinam um plano.");
		}

		const document = context.user.cpf ?? context.user.cnpj;
		if (!document) {
			throw new Error("Cadastre um CPF ou CNPJ antes de assinar um plano.");
		}

		const [plan] = await db
			.select()
			.from(schema.plan)
			.where(eq(schema.plan.id, data.planId))
			.limit(1);

		if (!plan || !plan.isActive) {
			throw new Error("Plano não encontrado ou indisponível.");
		}

		const { provider, client } = await getActiveGatewayClient();

		const { providerCustomerId } = await client.findOrCreateCustomer({
			name: context.user.name,
			taxId: document,
			email: context.user.email,
		});

		const [pixCharge] = await db
			.insert(schema.pixCharge)
			.values({
				userId: context.user.id,
				totalAmountInCents: plan.priceInCents,
				provider,
			})
			.returning();

		const charge = await client.createCharge({
			pixChargeId: pixCharge.id,
			providerCustomerId,
			valueInCents: plan.priceInCents,
			comment: `Assinatura ${plan.name}`,
			customer: {
				name: context.user.name,
				taxId: document,
				email: context.user.email,
			},
		});

		await db
			.update(schema.pixCharge)
			.set({ brCode: charge.brCode })
			.where(eq(schema.pixCharge.id, pixCharge.id));

		const [existing] = await db
			.select({ id: schema.subscription.id })
			.from(schema.subscription)
			.where(eq(schema.subscription.userId, context.user.id))
			.limit(1);

		if (existing) {
			// Não troca `planId`/`status` na hora — o member mantém o acesso atual
			// (trial ou plano pago vigente) até o webhook confirmar o pagamento
			// (`handleSubscriptionUpfrontPayment`), que aplica `pendingPlanId` de
			// fato. Evita perder acesso só por ter clicado em "assinar" e não
			// terminado de pagar.
			await db
				.update(schema.subscription)
				.set({
					pendingPlanId: plan.id,
					upfrontPixChargeId: pixCharge.id,
				})
				.where(eq(schema.subscription.id, existing.id));
		} else {
			await db.insert(schema.subscription).values({
				userId: context.user.id,
				planId: plan.id,
				status: "pending",
				upfrontPixChargeId: pixCharge.id,
			});
		}

		return {
			pixChargeId: pixCharge.id,
			charge: {
				brCode: charge.brCode,
				qrCodeImage: charge.qrCodeImage,
			},
		};
	});
