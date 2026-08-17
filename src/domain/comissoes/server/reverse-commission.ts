import { and, eq, inArray, sql } from "drizzle-orm";
import { schema } from "#/core/db";
import { dbTransactional } from "#/core/db/transactional";

/**
 * Reverte as comissões de rede geradas por uma solicitação paga, chamado
 * quando o webhook do gateway confirma um estorno TOTAL da cobrança PIX
 * (`routes/api/webhooks/payments`) — nunca em estorno parcial, onde não dá
 * pra saber que fração da comissão corresponde ao valor devolvido.
 *
 * Só reverte comissão ainda não sacada de fato:
 * - `pending`/`available` → ainda sentada no saldo do member
 *   (`user_balance.pendingBalanceInCents`/`availableBalanceInCents`), dá pra
 *   debitar sem risco; comissão vira `cancelled`.
 * - `paid` → já entrou num saque pago (`mark-withdrawal-paid.ts` via
 *   `mark-commissions-paid-fifo.ts`), o dinheiro já saiu de verdade; não dá
 *   pra estornar automaticamente sem risco de saldo negativo — fica como
 *   está e entra na lista de retorno pra alguém do financeiro decidir caso a
 *   caso (cobrar de volta, descontar de saque futuro, etc.).
 *
 * Uma transação por comissão (mesmo padrão de `promote-commissions.ts`) —
 * evita segurar uma conexão `neon-serverless` por um lote inteiro.
 */
export async function reverseCommissionsForServiceRequest(
	serviceRequestId: string,
): Promise<{ reversedIds: string[]; needsManualReviewIds: string[] }> {
	const commissions = await dbTransactional
		.select({ id: schema.commission.id, status: schema.commission.status })
		.from(schema.commission)
		.where(eq(schema.commission.serviceRequestId, serviceRequestId));

	const reversedIds: string[] = [];
	const needsManualReviewIds: string[] = [];

	for (const row of commissions) {
		if (row.status === "cancelled" || row.status === "expired") continue;

		if (row.status === "paid") {
			needsManualReviewIds.push(row.id);
			continue;
		}

		await dbTransactional.transaction(async (tx) => {
			const [commission] = await tx
				.select()
				.from(schema.commission)
				.where(
					and(
						eq(schema.commission.id, row.id),
						inArray(schema.commission.status, ["pending", "available"]),
					),
				)
				.limit(1);

			if (!commission) return;

			await tx
				.update(schema.commission)
				.set({ status: "cancelled" })
				.where(eq(schema.commission.id, commission.id));

			if (commission.status === "pending") {
				await tx
					.update(schema.userBalance)
					.set({
						pendingBalanceInCents: sql`greatest(${schema.userBalance.pendingBalanceInCents} - ${commission.amountInCents}, 0)`,
					})
					.where(eq(schema.userBalance.userId, commission.userId));
			} else {
				await tx
					.update(schema.userBalance)
					.set({
						availableBalanceInCents: sql`greatest(${schema.userBalance.availableBalanceInCents} - ${commission.amountInCents}, 0)`,
					})
					.where(eq(schema.userBalance.userId, commission.userId));
			}

			await tx.insert(schema.notification).values({
				userId: commission.userId,
				type: "commission_reversed",
				title: "Comissão revertida",
				message:
					"Uma comissão foi revertida porque o pagamento de origem foi estornado.",
				relatedId: serviceRequestId,
			});

			reversedIds.push(commission.id);
		});
	}

	return { reversedIds, needsManualReviewIds };
}
