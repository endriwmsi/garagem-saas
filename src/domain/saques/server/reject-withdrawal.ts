import { createServerFn } from "@tanstack/react-start";
import { eq, sql } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { rejectWithdrawalSchema } from "../schemas/withdrawal";

// Rejeitar devolve o valor reservado para availableBalanceInCents — ele foi
// debitado na criação da solicitação (request-withdrawal.ts).
export const rejectWithdrawal = createServerFn({ method: "POST" })
	.middleware([
		authMiddleware,
		requirePermission("financeiro:approve_withdrawals"),
	])
	.validator(rejectWithdrawalSchema)
	.handler(async ({ data, context }) => {
		const [withdrawal] = await db
			.select()
			.from(schema.withdrawal)
			.where(eq(schema.withdrawal.id, data.id))
			.limit(1);

		if (!withdrawal || withdrawal.status !== "pending") {
			throw new Error("Saque não encontrado ou já processado.");
		}

		await db
			.update(schema.withdrawal)
			.set({
				status: "rejected",
				processedAt: new Date(),
				processedById: context.user.id,
				notes: data.notes,
			})
			.where(eq(schema.withdrawal.id, data.id));

		await db
			.update(schema.userBalance)
			.set({
				availableBalanceInCents: sql`${schema.userBalance.availableBalanceInCents} + ${withdrawal.amountInCents}`,
			})
			.where(eq(schema.userBalance.userId, withdrawal.userId));

		await db.insert(schema.notification).values({
			userId: withdrawal.userId,
			type: "withdrawal_rejected",
			title: "Saque rejeitado",
			message: data.notes ?? "Seu saque foi rejeitado.",
			relatedId: data.id,
		});

		await logAudit({
			userId: context.user.id,
			action: "financeiro:reject_withdrawal",
			resource: "withdrawal",
			resourceId: data.id,
			metadata: data.notes ? { reason: data.notes } : undefined,
		});

		return { success: true as const };
	});
