import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { logAudit } from "#/core/auth/audit";
import { requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

const adminActivateSubscriptionSchema = z.object({
	userId: z.string().min(1),
	planId: z.string().min(1),
	endDate: z.string().min(1),
});

/**
 * Libera acesso pago pra um member sem cobrança PIX (cortesia/negociação
 * fora da plataforma) — admin escolhe o plano e a data de vencimento. Mesmo
 * mecanismo de `activate-subscription.ts` (upsert da linha única de
 * `subscription`), só que já nasce `active` (sem passar por `pending`) e sem
 * tocar na Woovi.
 */
export const adminActivateSubscription = createServerFn({ method: "POST" })
	.middleware([requirePermission("assinaturas:manage")])
	.validator(adminActivateSubscriptionSchema)
	.handler(async ({ data, context }) => {
		const [target] = await db
			.select({ accountType: schema.user.accountType })
			.from(schema.user)
			.where(eq(schema.user.id, data.userId))
			.limit(1);

		if (!target || target.accountType !== "member") {
			throw new Error("Usuário não encontrado.");
		}

		const [plan] = await db
			.select()
			.from(schema.plan)
			.where(eq(schema.plan.id, data.planId))
			.limit(1);

		if (!plan || !plan.isActive || plan.isDefault) {
			throw new Error("Plano não encontrado ou indisponível.");
		}

		const currentPeriodEnd = new Date(data.endDate);
		if (
			Number.isNaN(currentPeriodEnd.getTime()) ||
			currentPeriodEnd <= new Date()
		) {
			throw new Error("Escolha uma data futura.");
		}

		const currentPeriodStart = new Date();

		const [existing] = await db
			.select({ id: schema.subscription.id })
			.from(schema.subscription)
			.where(eq(schema.subscription.userId, data.userId))
			.limit(1);

		const values = {
			planId: plan.id,
			status: "active" as const,
			currentPeriodStart,
			currentPeriodEnd,
			trialExpiresAt: null,
			canceledAt: null,
			upfrontPixChargeId: null,
		};

		let subscriptionId: string;

		if (existing) {
			await db
				.update(schema.subscription)
				.set(values)
				.where(eq(schema.subscription.id, existing.id));
			subscriptionId = existing.id;
		} else {
			const [created] = await db
				.insert(schema.subscription)
				.values({ userId: data.userId, ...values })
				.returning({ id: schema.subscription.id });
			subscriptionId = created.id;
		}

		await db
			.delete(schema.subscriptionNotice)
			.where(eq(schema.subscriptionNotice.subscriptionId, subscriptionId));

		await logAudit({
			userId: context.user.id,
			action: "assinaturas:manage",
			resource: "subscription",
			resourceId: subscriptionId,
			metadata: {
				targetUserId: data.userId,
				planId: data.planId,
				endDate: data.endDate,
			},
		});

		return { success: true as const };
	});
