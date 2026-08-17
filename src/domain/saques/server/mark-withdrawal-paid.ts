import { createServerFn } from "@tanstack/react-start";
import { eq, sql } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { markCommissionsPaidFifo } from "#/domain/comissoes/server/mark-commissions-paid-fifo";
import { withdrawalActionSchema } from "../schemas/withdrawal";

export const markWithdrawalPaid = createServerFn({ method: "POST" })
	.middleware([
		authMiddleware,
		requirePermission("financeiro:approve_withdrawals"),
	])
	.validator(withdrawalActionSchema)
	.handler(async ({ data, context }) => {
		const [withdrawal] = await db
			.select()
			.from(schema.withdrawal)
			.where(eq(schema.withdrawal.id, data.id))
			.limit(1);

		if (!withdrawal || withdrawal.status !== "approved") {
			throw new Error("Saque precisa estar aprovado antes de ser pago.");
		}

		await db
			.update(schema.withdrawal)
			.set({ status: "paid", processedAt: new Date() })
			.where(eq(schema.withdrawal.id, data.id));

		await db
			.update(schema.userBalance)
			.set({
				totalWithdrawnInCents: sql`${schema.userBalance.totalWithdrawnInCents} + ${withdrawal.amountInCents}`,
			})
			.where(eq(schema.userBalance.userId, withdrawal.userId));

		await markCommissionsPaidFifo(withdrawal.userId, withdrawal.amountInCents);

		await db.insert(schema.notification).values({
			userId: withdrawal.userId,
			type: "withdrawal_paid",
			title: "Saque pago",
			message: "Seu saque foi pago.",
			relatedId: data.id,
		});

		await logAudit({
			userId: context.user.id,
			action: "financeiro:pay_withdrawal",
			resource: "withdrawal",
			resourceId: data.id,
		});

		return { success: true as const };
	});
