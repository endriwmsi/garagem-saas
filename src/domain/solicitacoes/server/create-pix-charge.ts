import { createServerFn } from "@tanstack/react-start";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { getActiveGatewayClient } from "#/domain/gateways/lib/get-active-gateway-client";

/**
 * Gera uma cobrança PIX (gateway ativo — ver `payment_gateway_config`)
 * cobrindo 1..N solicitações não pagas do próprio usuário de uma vez (seção
 * 7 — "pagar selecionadas"; o botão de pagamento avulso na tela de detalhe
 * chama isto com um array de 1 item). Sempre cria uma cobrança nova — se o
 * usuário abrir o modal de novo com a mesma seleção, gera outra cobrança; a
 * antiga simplesmente expira sem problema nenhum, nunca chega a ser marcada
 * como paga.
 */
export const createEnvioPixCharge = createServerFn({ method: "POST" })
	.middleware([authMiddleware])
	.validator(z.object({ serviceRequestIds: z.array(z.string().min(1)).min(1) }))
	.handler(async ({ data, context }) => {
		const requests = await db
			.select()
			.from(schema.serviceRequest)
			.where(
				and(
					inArray(schema.serviceRequest.id, data.serviceRequestIds),
					eq(schema.serviceRequest.userId, context.user.id),
					eq(schema.serviceRequest.paid, false),
				),
			);

		if (requests.length === 0) {
			throw new Error(
				"Nenhuma solicitação válida para pagamento nesta seleção.",
			);
		}

		const document = context.user.cpf ?? context.user.cnpj;
		if (!document) {
			throw new Error("Cadastre um CPF ou CNPJ antes de gerar a cobrança.");
		}

		const totalAmountInCents = requests.reduce(
			(sum, request) => sum + request.totalPriceInCents,
			0,
		);

		const { provider, client } = await getActiveGatewayClient();

		const { providerCustomerId } = await client.findOrCreateCustomer({
			name: context.user.name,
			taxId: document,
			email: context.user.email,
		});

		const [pixCharge] = await db
			.insert(schema.pixCharge)
			.values({ userId: context.user.id, totalAmountInCents, provider })
			.returning();

		const charge = await client.createCharge({
			pixChargeId: pixCharge.id,
			providerCustomerId,
			valueInCents: totalAmountInCents,
			comment:
				requests.length === 1
					? `Solicitação ${requests[0].id}`
					: `${requests.length} solicitações`,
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

		await db
			.update(schema.serviceRequest)
			.set({ pixChargeId: pixCharge.id, paymentStatus: "pending" })
			.where(
				inArray(
					schema.serviceRequest.id,
					requests.map((request) => request.id),
				),
			);

		return {
			pixChargeId: pixCharge.id,
			qrCode: {
				brCode: charge.brCode,
				qrCodeImage: charge.qrCodeImage,
			},
		};
	});
