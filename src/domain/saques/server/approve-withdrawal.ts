import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { requireCreationAllowed } from "#/core/license/cycle";
import { withdrawalActionSchema } from "../schemas/withdrawal";

// Só muda o status para "aprovado, aguardando pagamento" — o saldo já foi
// debitado na criação da solicitação (request-withdrawal.ts).
export const approveWithdrawal = createServerFn({ method: "POST" })
	.middleware([
		authMiddleware,
		requirePermission("financeiro:approve_withdrawals"),
	])
	.validator(withdrawalActionSchema)
	.handler(async ({ data, context }) => {
		await requireCreationAllowed();

		const [withdrawal] = await db
			.select({
				status: schema.withdrawal.status,
				userId: schema.withdrawal.userId,
			})
			.from(schema.withdrawal)
			.where(eq(schema.withdrawal.id, data.id))
			.limit(1);

		if (!withdrawal || withdrawal.status !== "pending") {
			throw new Error("Saque não encontrado ou já processado.");
		}

		await db
			.update(schema.withdrawal)
			.set({
				status: "approved",
				processedAt: new Date(),
				processedById: context.user.id,
			})
			.where(eq(schema.withdrawal.id, data.id));

		await db.insert(schema.notification).values({
			userId: withdrawal.userId,
			type: "withdrawal_approved",
			title: "Saque aprovado",
			message: "Seu saque foi aprovado e será pago em breve.",
			relatedId: data.id,
		});

		await logAudit({
			userId: context.user.id,
			action: "financeiro:approve_withdrawal",
			resource: "withdrawal",
			resourceId: data.id,
		});

		return { success: true as const };
	});
