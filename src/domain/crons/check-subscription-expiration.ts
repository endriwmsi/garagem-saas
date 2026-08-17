import { and, eq, inArray } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { db, schema } from "#/core/db";
import { subscriptionExpiringEmail } from "#/shared/lib/email-templates";
import { sendEmail } from "#/shared/lib/resend";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function daysUntil(date: Date): number {
	return Math.ceil((date.getTime() - Date.now()) / MS_PER_DAY);
}

/**
 * Cron diário (seção 5.8): avisa por e-mail nos marcos de `plan.warningDays`
 * e expira assinaturas vencidas sem confirmação de pagamento. `<=` em vez de
 * `===` no marco — se o cron ficar um dia sem rodar, ainda alcança os avisos
 * perdidos (idempotente por marco via `subscription_notice`).
 */
export async function checkSubscriptionExpiration(): Promise<{
	warned: number;
	expired: number;
}> {
	const rows = await db
		.select({ subscription: schema.subscription, plan: schema.plan })
		.from(schema.subscription)
		.innerJoin(schema.plan, eq(schema.subscription.planId, schema.plan.id))
		.where(inArray(schema.subscription.status, ["trial", "active"]));

	let warned = 0;
	let expired = 0;

	for (const { subscription, plan } of rows) {
		// Uma assinatura por iteração, isolada por try/catch (mesmo motivo do
		// promote-commissions ser 1 transação por comissão): erro numa única
		// linha (dado malformado, timeout pontual do Neon) não pode derrubar o
		// processamento das demais nem impedir o logAudit final de rodar.
		try {
			const expirationDate =
				subscription.status === "trial"
					? subscription.trialExpiresAt
					: subscription.currentPeriodEnd;

			if (!expirationDate) continue;

			const remaining = daysUntil(expirationDate);

			if (remaining < 0) {
				await db
					.update(schema.subscription)
					.set({ status: "expired" })
					.where(eq(schema.subscription.id, subscription.id));

				await db.insert(schema.notification).values({
					userId: subscription.userId,
					type: "subscription_expired",
					title: "Assinatura expirada",
					message: `Sua assinatura do plano ${plan.name} expirou. Renove para recuperar o acesso.`,
					relatedId: subscription.id,
				});

				expired += 1;
				continue;
			}

			for (const thresholdDays of plan.warningDays) {
				if (remaining > thresholdDays) continue;

				const [existingNotice] = await db
					.select({ id: schema.subscriptionNotice.id })
					.from(schema.subscriptionNotice)
					.where(
						and(
							eq(schema.subscriptionNotice.subscriptionId, subscription.id),
							eq(schema.subscriptionNotice.daysBeforeExpiration, thresholdDays),
						),
					)
					.limit(1);

				if (existingNotice) continue;

				const [user] = await db
					.select({ email: schema.user.email, name: schema.user.name })
					.from(schema.user)
					.where(eq(schema.user.id, subscription.userId))
					.limit(1);

				// E-mail e notificação in-app são canais independentes — falha no
				// Resend (ex: domínio não verificado) não pode impedir a
				// notificação in-app nem travar o registro da notice (senão o
				// cron reprocessa o mesmo marco todo dia enquanto o e-mail
				// estiver quebrado).
				if (user) {
					try {
						await sendEmail({
							to: user.email,
							...subscriptionExpiringEmail({
								name: user.name,
								planName: plan.name,
								remainingDays: remaining,
							}),
						});
					} catch (error) {
						console.error(
							`[check-subscription-expiration] falha ao enviar e-mail (subscription ${subscription.id}, ${thresholdDays}d)`,
							error,
						);
					}
				}

				await db.insert(schema.subscriptionNotice).values({
					subscriptionId: subscription.id,
					daysBeforeExpiration: thresholdDays,
				});

				await db.insert(schema.notification).values({
					userId: subscription.userId,
					type: "subscription_expiring",
					title: "Assinatura prestes a vencer",
					message: `Sua assinatura do plano ${plan.name} vence em ${remaining} dia(s). Renove para não perder o acesso.`,
					relatedId: subscription.id,
				});

				warned += 1;
			}
		} catch (error) {
			const detail =
				error instanceof Error
					? (error.cause ?? error.message)
					: JSON.stringify(error);
			console.error(
				`[check-subscription-expiration] falha ao processar subscription ${subscription.id}`,
				detail,
			);
		}
	}

	await logAudit({
		userId: null,
		action: "crons:check_subscription_expiration",
		resource: "subscription",
		metadata: { warned, expired },
	});

	return { warned, expired };
}
