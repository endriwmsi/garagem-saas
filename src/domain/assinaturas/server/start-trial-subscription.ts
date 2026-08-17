import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { getInstanceSettingsRow } from "#/domain/dashboard/lib/get-instance-settings-row";

const startTrialSubscriptionSchema = z.object({ planId: z.string().min(1) });

// Fallback só pro caso hipotético de faltar a linha singleton de
// `instance_settings` (sempre criada no wizard `/setup`) — o valor normal
// vem de `instanceSettings.trialDurationDays`, configurável por um seat com
// `configuracoes:manage`.
const FALLBACK_TRIAL_DURATION_DAYS = 7;

/**
 * Migra a subscription do member do plano padrão (ver
 * `getOrCreateDefaultPlan`) pra um plano pago em modo trial — só é permitido
 * uma vez por member: se a subscription atual já aponta pra um plano que não
 * é o padrão, o trial já foi usado (renovar/trocar depois disso cobra na
 * hora via `activate-subscription.ts`).
 */
export const startTrialSubscription = createServerFn({ method: "POST" })
	.middleware([authMiddleware])
	.validator(startTrialSubscriptionSchema)
	.handler(async ({ data, context }) => {
		if (context.user.accountType !== "member") {
			throw new Error("Apenas members assinam um plano.");
		}

		const [existing] = await db
			.select({ subscription: schema.subscription, plan: schema.plan })
			.from(schema.subscription)
			.innerJoin(schema.plan, eq(schema.subscription.planId, schema.plan.id))
			.where(eq(schema.subscription.userId, context.user.id))
			.limit(1);

		if (existing && !existing.plan.isDefault) {
			throw new Error("Você já usou seu teste grátis.");
		}

		const [plan] = await db
			.select()
			.from(schema.plan)
			.where(eq(schema.plan.id, data.planId))
			.limit(1);

		if (!plan || !plan.isActive || plan.isDefault) {
			throw new Error("Plano não encontrado ou indisponível.");
		}

		const instanceSettings = await getInstanceSettingsRow();
		const trialDurationDays =
			instanceSettings?.trialDurationDays ?? FALLBACK_TRIAL_DURATION_DAYS;

		const trialExpiresAt = new Date();
		trialExpiresAt.setDate(trialExpiresAt.getDate() + trialDurationDays);

		if (existing) {
			await db
				.update(schema.subscription)
				.set({
					planId: plan.id,
					status: "trial",
					trialExpiresAt,
					currentPeriodStart: null,
					currentPeriodEnd: null,
				})
				.where(eq(schema.subscription.id, existing.subscription.id));
		} else {
			await db.insert(schema.subscription).values({
				userId: context.user.id,
				planId: plan.id,
				status: "trial",
				trialExpiresAt,
			});
		}

		return { success: true as const };
	});
