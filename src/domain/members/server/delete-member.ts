import { createServerFn } from "@tanstack/react-start";
import { count, eq, or } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { getOwnerReferralCode } from "#/core/auth/referral-code";
import { db, schema } from "#/core/db";
import { dbTransactional } from "#/core/db/transactional";
import { deleteMemberSchema } from "../schemas/member";

/**
 * Exclusão real (não soft-delete) — só permitida quando o member não tem
 * nenhum histórico financeiro (envio, comissão, saque, uso de cupom): apagar
 * essas linhas destruiria rastro de auditoria/financeiro. Nesse caso a UI
 * deve orientar a banir em vez de excluir. `session`/`account` cascade
 * sozinhos (schema); o resto é limpo aqui numa transação.
 */
export const deleteMember = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("usuarios:delete")])
	.validator(deleteMemberSchema)
	.handler(async ({ data, context }) => {
		const [target] = await db
			.select({
				id: schema.user.id,
				accountType: schema.user.accountType,
				referralCode: schema.user.referralCode,
				name: schema.user.name,
			})
			.from(schema.user)
			.where(eq(schema.user.id, data.userId))
			.limit(1);

		if (!target || target.accountType !== "member") {
			throw new Error("Usuário não encontrado.");
		}

		const [{ value: serviceRequestCount }] = await db
			.select({ value: count() })
			.from(schema.serviceRequest)
			.where(eq(schema.serviceRequest.userId, target.id));

		const [{ value: commissionCount }] = await db
			.select({ value: count() })
			.from(schema.commission)
			.where(
				or(
					eq(schema.commission.userId, target.id),
					eq(schema.commission.payerUserId, target.id),
				),
			);

		const [{ value: withdrawalCount }] = await db
			.select({ value: count() })
			.from(schema.withdrawal)
			.where(eq(schema.withdrawal.userId, target.id));

		if (serviceRequestCount > 0 || commissionCount > 0 || withdrawalCount > 0) {
			throw new Error(
				"Este usuário possui histórico de envios, comissões ou saques e não pode ser excluído. Baná-lo em vez disso.",
			);
		}

		await dbTransactional.transaction(async (tx) => {
			const [subscription] = await tx
				.select({ id: schema.subscription.id })
				.from(schema.subscription)
				.where(eq(schema.subscription.userId, target.id))
				.limit(1);

			if (subscription) {
				await tx
					.delete(schema.subscriptionNotice)
					.where(eq(schema.subscriptionNotice.subscriptionId, subscription.id));
				await tx
					.delete(schema.subscription)
					.where(eq(schema.subscription.id, subscription.id));
			}

			await tx
				.delete(schema.userBalance)
				.where(eq(schema.userBalance.userId, target.id));
			await tx
				.delete(schema.notification)
				.where(eq(schema.notification.userId, target.id));
			await tx
				.delete(schema.inactivityNotice)
				.where(eq(schema.inactivityNotice.userId, target.id));

			// Downline cai sob o Owner da instalação — sai debaixo do usuário
			// excluído, mas nunca fica órfã de rede (mesma regra do cadastro sem
			// código, seção 5.1/5.9).
			const ownerReferralCode = await getOwnerReferralCode(tx);
			await tx
				.update(schema.user)
				.set({ referredBy: ownerReferralCode })
				.where(eq(schema.user.referredBy, target.referralCode));

			await tx
				.update(schema.feedback)
				.set({ userId: null })
				.where(eq(schema.feedback.userId, target.id));
			await tx
				.update(schema.auditLog)
				.set({ userId: null })
				.where(eq(schema.auditLog.userId, target.id));

			await tx.delete(schema.user).where(eq(schema.user.id, target.id));
		});

		await logAudit({
			userId: context.user.id,
			action: "usuarios:delete",
			resource: "user",
			resourceId: data.userId,
			metadata: { name: target.name },
		});

		return { success: true as const };
	});
