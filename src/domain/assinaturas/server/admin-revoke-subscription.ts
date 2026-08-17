import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { logAudit } from "#/core/auth/audit";
import { requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

const adminRevokeSubscriptionSchema = z.object({ userId: z.string().min(1) });

/**
 * Corta o acesso pago de um member na hora (admin) — diferente de
 * `cancel-subscription.ts` (o member cancela a própria renovação, mas
 * mantém acesso até `currentPeriodEnd`), aqui o bloqueio é imediato:
 * `getSubscriptionAccess` nega qualquer status que não seja `active`/`trial`
 * dentro do prazo, então só trocar o status já basta.
 */
export const adminRevokeSubscription = createServerFn({ method: "POST" })
	.middleware([requirePermission("assinaturas:manage")])
	.validator(adminRevokeSubscriptionSchema)
	.handler(async ({ data, context }) => {
		const [existing] = await db
			.select({ subscription: schema.subscription, plan: schema.plan })
			.from(schema.subscription)
			.innerJoin(schema.plan, eq(schema.subscription.planId, schema.plan.id))
			.where(eq(schema.subscription.userId, data.userId))
			.limit(1);

		if (!existing || existing.plan.isDefault) {
			throw new Error("Este usuário não tem assinatura paga pra revogar.");
		}

		const now = new Date();

		await db
			.update(schema.subscription)
			.set({ status: "canceled", canceledAt: now, currentPeriodEnd: now })
			.where(eq(schema.subscription.id, existing.subscription.id));

		await db
			.delete(schema.subscriptionNotice)
			.where(
				eq(schema.subscriptionNotice.subscriptionId, existing.subscription.id),
			);

		await logAudit({
			userId: context.user.id,
			action: "assinaturas:revoke",
			resource: "subscription",
			resourceId: existing.subscription.id,
			metadata: { targetUserId: data.userId },
		});

		return { success: true as const };
	});
