import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { schema } from "#/core/db";
import { dbTransactional } from "#/core/db/transactional";
import { requestWithdrawalSchema } from "../schemas/withdrawal";

/**
 * Só até `availableBalanceInCents` — nunca sobre `pendingBalanceInCents`
 * (seção 5.7). O valor é reservado (debitado) já na criação da solicitação,
 * dentro da mesma transação que checa o saldo, para duas solicitações
 * concorrentes não conseguirem sacar mais do que existe. Usa
 * `dbTransactional` pelo mesmo motivo da promoção de comissão: é um
 * check-then-act que o driver HTTP não sustenta com segurança.
 */
export const requestWithdrawal = createServerFn({ method: "POST" })
	.middleware([authMiddleware])
	.validator(requestWithdrawalSchema)
	.handler(async ({ data, context }) => {
		if (context.user.accountType !== "member") {
			throw new Error("Apenas members solicitam saque.");
		}

		return dbTransactional.transaction(async (tx) => {
			const [balance] = await tx
				.select()
				.from(schema.userBalance)
				.where(eq(schema.userBalance.userId, context.user.id))
				.limit(1);

			if (!balance || balance.availableBalanceInCents < data.amountInCents) {
				throw new Error("Saldo disponível insuficiente para este saque.");
			}

			await tx
				.update(schema.userBalance)
				.set({
					availableBalanceInCents:
						balance.availableBalanceInCents - data.amountInCents,
				})
				.where(eq(schema.userBalance.id, balance.id));

			const [withdrawal] = await tx
				.insert(schema.withdrawal)
				.values({
					userId: context.user.id,
					amountInCents: data.amountInCents,
				})
				.returning();

			return withdrawal;
		});
	});
