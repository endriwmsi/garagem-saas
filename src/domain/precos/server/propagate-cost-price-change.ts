import { and, eq } from "drizzle-orm";
import { schema } from "#/core/db";
import type { Transaction } from "#/core/db/transactional";

const MAX_LEVELS = 10;

/**
 * Propaga pra baixo na rede de indicação quando o preço de revenda de
 * alguém sobe — esse valor é literalmente o preço de custo de quem essa
 * pessoa indicou (seção 5.7, `resolveCostPriceInCents`). Sem isso o
 * `costPriceInCents` congelado em `user_service_price` do indicado fica
 * desatualizado até ele reabrir a tela de preços e salvar de novo.
 *
 * Pra cada indicado direto com preço configurado pro serviço: atualiza o
 * custo congelado; se isso deixasse a revenda dele abaixo do novo custo
 * (margem negativa), ajusta a revenda pro mesmo valor do custo — nunca
 * reduz uma revenda que já estava acima. Notifica (in-app) e acumula o id
 * pra push em lote depois do commit. Se a revenda dele mudou por causa do
 * ajuste, o custo de quem ELE indicou também mudou — por isso a recursão,
 * até 10 níveis (mesmo limite de `processCommission`), mas só desce pelos
 * ramos que realmente mudaram.
 */
export async function propagateCostPriceIncrease(
	tx: Transaction,
	referrerReferralCode: string,
	serviceId: string,
	serviceTitle: string,
	newCostForChildren: number,
	notifiedUserIds: string[],
	level = 1,
): Promise<void> {
	if (level > MAX_LEVELS) return;

	const children = await tx
		.select({
			id: schema.user.id,
			referralCode: schema.user.referralCode,
		})
		.from(schema.user)
		.where(eq(schema.user.referredBy, referrerReferralCode));

	for (const child of children) {
		const [price] = await tx
			.select({
				id: schema.userServicePrice.id,
				costPriceInCents: schema.userServicePrice.costPriceInCents,
				resalePriceInCents: schema.userServicePrice.resalePriceInCents,
			})
			.from(schema.userServicePrice)
			.where(
				and(
					eq(schema.userServicePrice.userId, child.id),
					eq(schema.userServicePrice.serviceId, serviceId),
					eq(schema.userServicePrice.isActive, true),
				),
			)
			.limit(1);

		if (!price || newCostForChildren <= price.costPriceInCents) continue;

		const adjustedResaleInCents = Math.max(
			price.resalePriceInCents,
			newCostForChildren,
		);

		await tx
			.update(schema.userServicePrice)
			.set({
				costPriceInCents: newCostForChildren,
				resalePriceInCents: adjustedResaleInCents,
			})
			.where(eq(schema.userServicePrice.id, price.id));

		await tx.insert(schema.notification).values({
			userId: child.id,
			type: "service_cost_changed",
			title: "Preço de custo atualizado",
			message: `O preço de custo do serviço ${serviceTitle} mudou. Acesse a plataforma para reajustar seu preço de revenda.`,
			relatedId: serviceId,
			link: "/minha-rede",
		});

		notifiedUserIds.push(child.id);

		if (adjustedResaleInCents > price.resalePriceInCents) {
			await propagateCostPriceIncrease(
				tx,
				child.referralCode,
				serviceId,
				serviceTitle,
				adjustedResaleInCents,
				notifiedUserIds,
				level + 1,
			);
		}
	}
}
