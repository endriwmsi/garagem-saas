import { eq } from "drizzle-orm";
import { db, schema } from "#/core/db";

/**
 * Plano da assinatura atual (qualquer status) — diferente de "acesso
 * liberado" (`getSubscriptionAccess`, que também olha vencimento/trial).
 * Usado só pra saber QUAL plano, pra checagens de disponibilidade/capacidade
 * (serviço restrito por plano, gate de preço de rede).
 */
export async function getUserPlanId(userId: string): Promise<string | null> {
	const [row] = await db
		.select({ planId: schema.subscription.planId })
		.from(schema.subscription)
		.where(eq(schema.subscription.userId, userId))
		.limit(1);
	return row?.planId ?? null;
}
