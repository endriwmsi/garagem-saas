import { and, eq, sql } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { getOwnerReferralCode } from "#/core/auth/referral-code";
import { db, schema } from "#/core/db";
import { dbTransactional } from "#/core/db/transactional";
import {
	userInactivitySuspendedEmail,
	userInactivityWarningEmail,
} from "#/shared/lib/email-templates";
import { sendEmail } from "#/shared/lib/resend";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const THRESHOLDS = [30, 45, 60, 75, 90] as const;
const FINAL_THRESHOLD = 90;

/**
 * Cron diário (seção 5.9). `>=` em vez de `===` no marco, pela mesma razão
 * de `check-subscription-expiration`: idempotente por marco via
 * `inactivity_notice`, então alcança marcos perdidos se o cron ficar um dia
 * sem rodar. Aos 90 dias, além do e-mail, suspende comissões e reverte a
 * rede — feito numa transação por usuário (múltiplas linhas afetadas:
 * `user.commissionsSuspended`, `commission` pendentes, `user_balance`,
 * downline inteira).
 */
export async function checkUserInactivity(): Promise<{
	warned: number;
	suspended: number;
}> {
	const members = await db
		.select({
			id: schema.user.id,
			name: schema.user.name,
			email: schema.user.email,
			lastLoginAt: schema.user.lastLoginAt,
			createdAt: schema.user.createdAt,
			referralCode: schema.user.referralCode,
			commissionsSuspended: schema.user.commissionsSuspended,
		})
		.from(schema.user)
		.where(eq(schema.user.accountType, "member"));

	let warned = 0;
	let suspended = 0;

	for (const member of members) {
		const baseline = member.lastLoginAt ?? member.createdAt;
		const daysSinceLogin = Math.floor(
			(Date.now() - baseline.getTime()) / MS_PER_DAY,
		);

		for (const thresholdDays of THRESHOLDS) {
			if (daysSinceLogin < thresholdDays) continue;

			const [existingNotice] = await db
				.select({ id: schema.inactivityNotice.id })
				.from(schema.inactivityNotice)
				.where(
					and(
						eq(schema.inactivityNotice.userId, member.id),
						eq(schema.inactivityNotice.thresholdDays, thresholdDays),
					),
				)
				.limit(1);

			if (existingNotice) continue;

			const isFinal = thresholdDays === FINAL_THRESHOLD;

			// Uma falha de e-mail não pode travar os outros marcos/usuários do
			// lote — sem registrar a notice, o próximo cron tenta de novo (e o
			// marco final não suspende comissões/reverte rede sem o aviso ir).
			try {
				await sendEmail({
					to: member.email,
					...(isFinal
						? userInactivitySuspendedEmail({
								name: member.name,
								thresholdDays,
							})
						: userInactivityWarningEmail({
								name: member.name,
								thresholdDays,
							})),
				});
			} catch (error) {
				console.error(
					`[check-user-inactivity] falha ao avisar usuário ${member.id} (${thresholdDays}d)`,
					error,
				);
				continue;
			}

			await db.insert(schema.inactivityNotice).values({
				userId: member.id,
				thresholdDays,
			});
			warned += 1;

			if (isFinal && !member.commissionsSuspended) {
				await dbTransactional.transaction(async (tx) => {
					await tx
						.update(schema.user)
						.set({ commissionsSuspended: true })
						.where(eq(schema.user.id, member.id));

					const pendingCommissions = await tx
						.select()
						.from(schema.commission)
						.where(
							and(
								eq(schema.commission.userId, member.id),
								eq(schema.commission.status, "pending"),
							),
						);

					for (const commission of pendingCommissions) {
						await tx
							.update(schema.commission)
							.set({ status: "cancelled" })
							.where(eq(schema.commission.id, commission.id));

						await tx
							.update(schema.userBalance)
							.set({
								pendingBalanceInCents: sql`greatest(${schema.userBalance.pendingBalanceInCents} - ${commission.amountInCents}, 0)`,
							})
							.where(eq(schema.userBalance.userId, member.id));
					}

					// Downline cai sob o Owner da instalação — sai debaixo do
					// usuário inativo, mas nunca fica órfã de rede (seção 5.9).
					const ownerReferralCode = await getOwnerReferralCode(tx);
					await tx
						.update(schema.user)
						.set({ referredBy: ownerReferralCode })
						.where(eq(schema.user.referredBy, member.referralCode));
				});

				suspended += 1;
			}
		}
	}

	await logAudit({
		userId: null,
		action: "crons:check_user_inactivity",
		resource: "user",
		metadata: { warned, suspended },
	});

	return { warned, suspended };
}
