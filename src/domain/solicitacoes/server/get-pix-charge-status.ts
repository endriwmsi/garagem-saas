import { createServerFn } from "@tanstack/react-start";
import { and, eq } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

/**
 * Consultado via polling pelo modal de pagamento (seção 7) enquanto ele
 * segue aberto — o webhook da Woovi é quem realmente confirma o pagamento
 * (`status: "confirmed"`), isto aqui só lê o que já foi gravado.
 */
export const getPixChargeStatus = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.validator((id: unknown) => (typeof id === "string" ? id : ""))
	.handler(async ({ data: pixChargeId, context }) => {
		const [charge] = await db
			.select({
				id: schema.pixCharge.id,
				status: schema.pixCharge.status,
			})
			.from(schema.pixCharge)
			.where(
				and(
					eq(schema.pixCharge.id, pixChargeId),
					eq(schema.pixCharge.userId, context.user.id),
				),
			)
			.limit(1);

		if (!charge) {
			throw new Error("Cobrança não encontrada.");
		}

		return charge;
	});
