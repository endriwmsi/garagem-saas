import { createServerFn } from "@tanstack/react-start";
import { eq, sql } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { setCommissionStatusSchema } from "../schemas/commission";

// Seat pode setar qualquer status manualmente (reconciliação/correção). Só a
// dupla available<->paid mexe em userBalance (reflete saque, seção 5.7); as
// demais transições (pending/expired/cancelled) são só rótulo — carência e
// promoção pra available continuam exclusivas do cron `promote-commissions`.
export const setCommissionStatus = createServerFn({ method: "POST" })
	.middleware([
		authMiddleware,
		requirePermission("financeiro:approve_withdrawals"),
	])
	.validator(setCommissionStatusSchema)
	.handler(async ({ data, context }) => {
		const [commission] = await db
			.select()
			.from(schema.commission)
			.where(eq(schema.commission.id, data.id))
			.limit(1);

		if (!commission) {
			throw new Error("Comissão não encontrada.");
		}

		if (commission.status === data.status) {
			throw new Error("Comissão já está nesse status.");
		}

		if (data.status === "paid") {
			if (commission.status !== "available") {
				throw new Error("Comissão precisa estar disponível para ser paga.");
			}

			await db
				.update(schema.commission)
				.set({ status: "paid", paidAt: new Date() })
				.where(eq(schema.commission.id, data.id));

			await db
				.update(schema.userBalance)
				.set({
					availableBalanceInCents: sql`greatest(${schema.userBalance.availableBalanceInCents} - ${commission.amountInCents}, 0)`,
					totalWithdrawnInCents: sql`${schema.userBalance.totalWithdrawnInCents} + ${commission.amountInCents}`,
				})
				.where(eq(schema.userBalance.userId, commission.userId));
		} else if (commission.status === "paid") {
			if (data.status !== "available") {
				throw new Error(
					"Desfaça o pagamento (volte para disponível) antes de mudar para outro status.",
				);
			}

			await db
				.update(schema.commission)
				.set({ status: "available", paidAt: null })
				.where(eq(schema.commission.id, data.id));

			await db
				.update(schema.userBalance)
				.set({
					availableBalanceInCents: sql`${schema.userBalance.availableBalanceInCents} + ${commission.amountInCents}`,
					totalWithdrawnInCents: sql`greatest(${schema.userBalance.totalWithdrawnInCents} - ${commission.amountInCents}, 0)`,
				})
				.where(eq(schema.userBalance.userId, commission.userId));
		} else {
			await db
				.update(schema.commission)
				.set({ status: data.status })
				.where(eq(schema.commission.id, data.id));
		}

		await logAudit({
			userId: context.user.id,
			action: "financeiro:set_commission_status",
			resource: "commission",
			resourceId: data.id,
			metadata: { from: commission.status, to: data.status },
		});

		return { success: true as const };
	});
