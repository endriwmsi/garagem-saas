import { eq, sql } from "drizzle-orm";
import { schema } from "#/core/db";
import { dbTransactional } from "#/core/db/transactional";
import { resolveEffectiveCostPriceInCents } from "#/domain/precos/server/resolve-cost-price";
import { sendPushToUsers } from "#/domain/push/server/send-push-notification";

const MAX_LEVELS = 10;
const GRACE_PERIOD_DAYS = 7;

/**
 * Sobe a cadeia de indicação (`referredBy`, por código) a partir de quem
 * solicitou o envio, até no máximo 10 níveis (seção 5.7). Cada nível recebe
 * `(custo cobrado de quem ele indicou − seu próprio custo) × quantity` — a
 * margem real que esse nível cobrou especificamente do nível abaixo dele
 * (preço por indicado, seção 5.7 revisada: não é mais um valor uniforme por
 * nível, cada indicado paga o que seu indicador configurou para ele). Owner,
 * seats e members com `commissionsSuspended` são pulados (mas a cadeia
 * continua subindo através deles, e o "descendente" usado no cálculo do
 * próximo nível pago continua sendo eles). Usa `dbTransactional`
 * (neon-serverless) por precisar de `db.transaction()` interativa de
 * verdade — não sustentável no driver HTTP.
 *
 * Chamado pelo webhook da Woovi quando um envio é confirmado como pago.
 */
export async function processCommission(
	serviceRequestId: string,
): Promise<void> {
	const recipientIds: string[] = [];

	await dbTransactional.transaction(async (tx) => {
		const [request] = await tx
			.select({
				id: schema.serviceRequest.id,
				userId: schema.serviceRequest.userId,
				serviceId: schema.serviceRequest.serviceId,
				quantity: schema.serviceRequest.quantity,
			})
			.from(schema.serviceRequest)
			.where(eq(schema.serviceRequest.id, serviceRequestId))
			.limit(1);

		if (!request) return;

		const [requester] = await tx
			.select({ referredBy: schema.user.referredBy })
			.from(schema.user)
			.where(eq(schema.user.id, request.userId))
			.limit(1);

		let referralCode = requester?.referredBy ?? null;
		// Quem paga o custo que financia a comissão deste nível — começa no
		// próprio comprador; a cada nível pago (ou pulado) vira quem acabou de
		// ser avaliado, porque o custo QUE ELE PAGOU é exatamente o que quem o
		// indicou cobrou dele (preço por indicado, não mais uniforme).
		let descendantUserId = request.userId;
		const availableAt = new Date(
			Date.now() + GRACE_PERIOD_DAYS * 24 * 60 * 60 * 1000,
		);

		for (let level = 1; level <= MAX_LEVELS && referralCode; level++) {
			const [candidate] = await tx
				.select({
					id: schema.user.id,
					accountType: schema.user.accountType,
					isOwner: schema.user.isOwner,
					commissionsSuspended: schema.user.commissionsSuspended,
					referredBy: schema.user.referredBy,
				})
				.from(schema.user)
				.where(eq(schema.user.referralCode, referralCode))
				.limit(1);

			if (!candidate) break;
			referralCode = candidate.referredBy;

			if (
				candidate.isOwner ||
				candidate.accountType === "seat" ||
				candidate.commissionsSuspended
			) {
				descendantUserId = candidate.id;
				continue;
			}

			const descendantCostInCents = await resolveEffectiveCostPriceInCents(
				descendantUserId,
				request.serviceId,
				tx,
			);
			const candidateCostInCents = await resolveEffectiveCostPriceInCents(
				candidate.id,
				request.serviceId,
				tx,
			);

			const amountInCents =
				(descendantCostInCents - candidateCostInCents) * request.quantity;

			descendantUserId = candidate.id;

			if (amountInCents <= 0) continue;

			await tx.insert(schema.commission).values({
				userId: candidate.id,
				serviceRequestId: request.id,
				payerUserId: request.userId,
				amountInCents,
				level: String(level),
				availableAt,
			});

			const [balance] = await tx
				.select({ id: schema.userBalance.id })
				.from(schema.userBalance)
				.where(eq(schema.userBalance.userId, candidate.id))
				.limit(1);

			if (balance) {
				await tx
					.update(schema.userBalance)
					.set({
						pendingBalanceInCents: sql`${schema.userBalance.pendingBalanceInCents} + ${amountInCents}`,
					})
					.where(eq(schema.userBalance.id, balance.id));
			} else {
				await tx.insert(schema.userBalance).values({
					userId: candidate.id,
					pendingBalanceInCents: amountInCents,
				});
			}

			await tx.insert(schema.notification).values({
				userId: candidate.id,
				type: "commission_received",
				title: "Nova comissão",
				message: `Você recebeu uma comissão referente a um envio pago.`,
				relatedId: request.id,
			});

			recipientIds.push(candidate.id);
		}
	});

	if (recipientIds.length > 0) {
		try {
			await sendPushToUsers(recipientIds, {
				title: "Nova comissão",
				body: "Você recebeu uma comissão referente a um envio pago.",
				link: "/saldo",
			});
		} catch (error) {
			console.error("[process-commission] falha ao enviar push", error);
		}
	}
}
