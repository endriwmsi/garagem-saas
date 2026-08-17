import { and, eq, lte, sql } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { db, schema } from "#/core/db";
import { dbTransactional } from "#/core/db/transactional";
import { sendPushToUsers } from "#/domain/push/server/send-push-notification";
import { formatCentsToBRL } from "#/shared/lib/utils";

/**
 * Cron diário (seção 5.7): toda comissão `pending` cujo `availableAt` já
 * passou vira `available`, e o valor migra de `pendingBalanceInCents` para
 * `availableBalanceInCents`. Uma transação por comissão (não uma mega
 * transação para o lote inteiro) — evita segurar uma conexão
 * `neon-serverless` por tempo longo com potencialmente muitas linhas.
 */
export async function promoteCommissions(): Promise<{ promoted: number }> {
	const due = await dbTransactional
		.select({ id: schema.commission.id })
		.from(schema.commission)
		.where(
			and(
				eq(schema.commission.status, "pending"),
				lte(schema.commission.availableAt, new Date()),
			),
		);

	let promoted = 0;
	const promotedByUser = new Map<string, number>();

	for (const { id } of due) {
		await dbTransactional.transaction(async (tx) => {
			const [commission] = await tx
				.select()
				.from(schema.commission)
				.where(
					and(
						eq(schema.commission.id, id),
						eq(schema.commission.status, "pending"),
					),
				)
				.limit(1);

			if (!commission) return;

			await tx
				.update(schema.commission)
				.set({ status: "available" })
				.where(eq(schema.commission.id, commission.id));

			await tx
				.update(schema.userBalance)
				.set({
					pendingBalanceInCents: sql`greatest(${schema.userBalance.pendingBalanceInCents} - ${commission.amountInCents}, 0)`,
					availableBalanceInCents: sql`${schema.userBalance.availableBalanceInCents} + ${commission.amountInCents}`,
				})
				.where(eq(schema.userBalance.userId, commission.userId));

			promoted += 1;
			promotedByUser.set(
				commission.userId,
				(promotedByUser.get(commission.userId) ?? 0) + commission.amountInCents,
			);
		});
	}

	// Uma notificação/push por usuário para a rodada inteira (não por
	// comissão) — evita spam se muitas comissões promoverem no mesmo dia para
	// o mesmo usuário.
	for (const [userId, amountInCents] of promotedByUser) {
		await db.insert(schema.notification).values({
			userId,
			type: "balance_available",
			title: "Saldo disponível",
			message: `Você tem ${formatCentsToBRL(amountInCents)} disponível para saque.`,
		});
	}

	if (promotedByUser.size > 0) {
		try {
			await sendPushToUsers([...promotedByUser.keys()], {
				title: "Saldo disponível",
				body: "Você tem um novo valor liberado para saque.",
				link: "/saldo",
			});
		} catch (error) {
			console.error("[promote-commissions] falha ao enviar push", error);
		}
	}

	if (promoted > 0) {
		await logAudit({
			userId: null,
			action: "crons:promote_commissions",
			resource: "commission",
			metadata: { promoted },
		});
	}

	return { promoted };
}
