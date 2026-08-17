import { and, asc, eq } from "drizzle-orm";
import { db, schema } from "#/core/db";

/**
 * Aloca `targetAmountInCents` já sacado por `userId` contra as comissões
 * `available` mais antigas dele (FIFO por `availableAt`), marcando-as
 * `paid`. Comissão não é fracionável (não existe "valor parcialmente
 * pago"), então a última linha selecionada pode ultrapassar o alvo — é uma
 * aproximação aceita (seção de saque não linka 1:1 com comissão, é saldo
 * agregado). Só mexe em `commission`; `userBalance` já foi ajustado por quem
 * chamou (request/approve/mark-paid de saque), então não duplica o débito
 * aqui.
 */
export async function markCommissionsPaidFifo(
	userId: string,
	targetAmountInCents: number,
): Promise<{ markedCount: number; markedAmountInCents: number }> {
	if (targetAmountInCents <= 0) {
		return { markedCount: 0, markedAmountInCents: 0 };
	}

	const candidates = await db
		.select({
			id: schema.commission.id,
			amountInCents: schema.commission.amountInCents,
		})
		.from(schema.commission)
		.where(
			and(
				eq(schema.commission.userId, userId),
				eq(schema.commission.status, "available"),
			),
		)
		.orderBy(asc(schema.commission.availableAt));

	let accumulated = 0;
	const idsToMark: string[] = [];
	for (const candidate of candidates) {
		if (accumulated >= targetAmountInCents) break;
		idsToMark.push(candidate.id);
		accumulated += candidate.amountInCents;
	}

	if (idsToMark.length === 0) {
		return { markedCount: 0, markedAmountInCents: 0 };
	}

	const paidAt = new Date();
	for (const id of idsToMark) {
		await db
			.update(schema.commission)
			.set({ status: "paid", paidAt })
			.where(eq(schema.commission.id, id));
	}

	return { markedCount: idsToMark.length, markedAmountInCents: accumulated };
}
