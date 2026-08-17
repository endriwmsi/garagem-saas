import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "#/core/db";
import { dbTransactional } from "#/core/db/transactional";
import { sendPushToUsers } from "#/domain/push/server/send-push-notification";
import { propagateCostPriceIncrease } from "./propagate-cost-price-change";
import { resolveCostPriceInCents } from "./resolve-cost-price";

export type SetPricesResult = {
	succeeded: string[];
	failed: { userId: string; reason: string }[];
};

/**
 * Núcleo exclusivo da tela admin (`/gerenciar-rede`, qualquer usuário,
 * individual ou em lote) — sobrescreve o `resalePriceInCents` de quem quiser
 * (o próprio custo é recalculado a partir do indicador dele,
 * `resolveCostPriceInCents`, e cascateia pros descendentes via
 * `propagateCostPriceIncrease`). Um member NUNCA passa por aqui: o custo que
 * ele define pros próprios indicados diretos é `setCostForReferrals`
 * (`set-referral-cost.ts`), que grava o custo direto por indicado em vez de
 * derivar de um valor uniforme.
 *
 * IDs inválidos (usuário inexistente, não-member, ou preço abaixo do custo
 * já herdado daquele usuário) são pulados e reportados em `failed` — não
 * abortam os demais itens do lote, cada um é independente dentro da mesma
 * transação.
 */
export async function setPricesForUsers(
	targetUserIds: string[],
	serviceId: string,
	resalePriceInCents: number,
): Promise<SetPricesResult> {
	const uniqueIds = [...new Set(targetUserIds)];

	const [service] = await db
		.select({ title: schema.services.title })
		.from(schema.services)
		.where(eq(schema.services.id, serviceId))
		.limit(1);

	if (!service) {
		throw new Error("Serviço não encontrado.");
	}

	const targets = await db
		.select({
			id: schema.user.id,
			accountType: schema.user.accountType,
			referralCode: schema.user.referralCode,
		})
		.from(schema.user)
		.where(inArray(schema.user.id, uniqueIds));

	const targetsById = new Map(targets.map((target) => [target.id, target]));

	const notifiedUserIds: string[] = [];
	const succeeded: string[] = [];
	const failed: { userId: string; reason: string }[] = [];

	await dbTransactional.transaction(async (tx) => {
		for (const userId of uniqueIds) {
			const target = targetsById.get(userId);

			if (!target) {
				failed.push({ userId, reason: "Usuário não encontrado." });
				continue;
			}

			if (target.accountType !== "member") {
				failed.push({
					userId,
					reason: "Somente members têm preço de revenda.",
				});
				continue;
			}

			const costPriceInCents = await resolveCostPriceInCents(
				userId,
				serviceId,
				tx,
			);

			if (resalePriceInCents < costPriceInCents) {
				failed.push({
					userId,
					reason:
						"O preço de revenda não pode ser menor do que o custo do usuário.",
				});
				continue;
			}

			const [existing] = await tx
				.select({ id: schema.userServicePrice.id })
				.from(schema.userServicePrice)
				.where(
					and(
						eq(schema.userServicePrice.userId, userId),
						eq(schema.userServicePrice.serviceId, serviceId),
					),
				)
				.limit(1);

			if (existing) {
				await tx
					.update(schema.userServicePrice)
					.set({ costPriceInCents, resalePriceInCents, isActive: true })
					.where(eq(schema.userServicePrice.id, existing.id));
			} else {
				await tx.insert(schema.userServicePrice).values({
					userId,
					serviceId,
					costPriceInCents,
					resalePriceInCents,
				});
			}

			await propagateCostPriceIncrease(
				tx,
				target.referralCode,
				serviceId,
				service.title,
				resalePriceInCents,
				notifiedUserIds,
			);

			succeeded.push(userId);
		}
	});

	if (notifiedUserIds.length > 0) {
		try {
			await sendPushToUsers(notifiedUserIds, {
				title: "Preço de custo atualizado",
				body: `O preço de custo do serviço ${service.title} mudou. Acesse a plataforma para reajustar seu preço de revenda.`,
				link: "/minha-rede",
			});
		} catch (error) {
			console.error("[set-network-price] falha ao enviar push", error);
		}
	}

	return { succeeded, failed };
}
