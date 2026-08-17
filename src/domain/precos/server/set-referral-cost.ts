import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "#/core/db";
import { dbTransactional } from "#/core/db/transactional";
import { sendPushToUsers } from "#/domain/push/server/send-push-notification";
import { propagateCostPriceIncrease } from "./propagate-cost-price-change";
import { resolveEffectiveCostPriceInCents } from "./resolve-cost-price";
import type { SetPricesResult } from "./set-network-price";

/**
 * Núcleo de `setReferralCostPrice` — um member define quanto CADA indicado
 * direto paga por um serviço (seção 5.7 revisada: preço específico por
 * indicado, não mais um valor uniforme aplicado a todos). Autorização (só
 * indicados diretos) é responsabilidade de quem chama.
 *
 * Grava `costPriceInCents` direto na linha do indicado (em vez de derivar da
 * revenda uniforme de quem indicou, como `resolveCostPriceInCents` fazia).
 * Nunca reduz a revenda (`resalePriceInCents`) que o indicado já cobra dos
 * PRÓPRIOS indicados dele — só sobe, se o novo custo ultrapassar o que ele já
 * cobrava (mesma lógica de "nunca zera preço" de `propagateCostPriceIncrease`,
 * reaproveitada aqui pra cascatear a alta pros descendentes dele também).
 */
export async function setCostForReferrals(
	targetUserIds: string[],
	serviceId: string,
	costPriceInCents: number,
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

			const [existing] = await tx
				.select({
					id: schema.userServicePrice.id,
					resalePriceInCents: schema.userServicePrice.resalePriceInCents,
				})
				.from(schema.userServicePrice)
				.where(
					and(
						eq(schema.userServicePrice.userId, userId),
						eq(schema.userServicePrice.serviceId, serviceId),
					),
				)
				.limit(1);

			// Revenda atual do indicado (o que ele já cobra dos descendentes
			// dele) — se ele nunca configurou nada, usa o custo efetivo dele
			// até agora como piso, pra não "zerar" o que ele já pagava.
			const currentResaleInCents =
				existing?.resalePriceInCents ??
				(await resolveEffectiveCostPriceInCents(userId, serviceId, tx));
			const newResaleInCents = Math.max(currentResaleInCents, costPriceInCents);

			if (existing) {
				await tx
					.update(schema.userServicePrice)
					.set({
						costPriceInCents,
						resalePriceInCents: newResaleInCents,
						isActive: true,
					})
					.where(eq(schema.userServicePrice.id, existing.id));
			} else {
				await tx.insert(schema.userServicePrice).values({
					userId,
					serviceId,
					costPriceInCents,
					resalePriceInCents: newResaleInCents,
				});
			}

			if (newResaleInCents > currentResaleInCents) {
				await propagateCostPriceIncrease(
					tx,
					target.referralCode,
					serviceId,
					service.title,
					newResaleInCents,
					notifiedUserIds,
				);
			}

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
			console.error("[set-referral-cost] falha ao enviar push", error);
		}
	}

	return { succeeded, failed };
}
