import { eq } from "drizzle-orm";
import { db, schema } from "#/core/db";

/**
 * Plano institucional atribuído automaticamente a toda `subscription` nova
 * (ver `register-member.ts`) — nunca exibido em `listActivePlans`/`listPlans`
 * (filtrado por `isDefault`), só existe pra `subscription.planId` sempre ter
 * um valor válido antes do member escolher um plano pago de verdade.
 * `isActive: false` mantém a semântica de "não oferecível" mesmo se algum
 * código futuro filtrar só por `isActive`.
 */
export async function getOrCreateDefaultPlan(): Promise<
	typeof schema.plan.$inferSelect
> {
	const [existing] = await db
		.select()
		.from(schema.plan)
		.where(eq(schema.plan.isDefault, true))
		.limit(1);

	if (existing) return existing;

	const [created] = await db
		.insert(schema.plan)
		.values({
			name: "Padrão",
			cycle: "MONTHLY",
			priceInCents: 0,
			isActive: false,
			isDefault: true,
		})
		.returning();

	return created;
}
