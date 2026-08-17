import { and, eq } from "drizzle-orm";
import { db, schema } from "#/core/db";
import type { Transaction } from "#/core/db/transactional";

/**
 * O que este member paga pelo serviço (seção 5.7: `user_service_price.costPriceInCents`,
 * "o que este member paga"). Não é um valor fixo por serviço — é o
 * `resalePriceInCents` que quem o indicou ("cada um define seu preço de
 * revenda", seção 4) configurou para esse serviço. Sem indicador, ou se o
 * indicador nunca configurou preço para este serviço, cai no preço base do
 * catálogo.
 *
 * Aceita opcionalmente uma `tx` (default: `db`, conexão HTTP normal) — chamado
 * de dentro de `setPricesForUsers` (bulk), onde um usuário e um descendente
 * dele podem estar no mesmo lote: sem ler pela mesma transação, o custo do
 * descendente ficaria calculado sobre o valor antigo do ancestral (ainda não
 * commitado), não sobre o valor que está sendo aplicado agora.
 */
export async function resolveCostPriceInCents(
	userId: string,
	serviceId: string,
	client: typeof db | Transaction = db,
): Promise<number> {
	const [service] = await client
		.select({ basePriceInCents: schema.services.basePriceInCents })
		.from(schema.services)
		.where(eq(schema.services.id, serviceId))
		.limit(1);

	if (!service) {
		throw new Error("Serviço não encontrado.");
	}

	const [member] = await client
		.select({ referredBy: schema.user.referredBy })
		.from(schema.user)
		.where(eq(schema.user.id, userId))
		.limit(1);

	if (!member?.referredBy) {
		return service.basePriceInCents;
	}

	const [referrer] = await client
		.select({ id: schema.user.id })
		.from(schema.user)
		.where(eq(schema.user.referralCode, member.referredBy))
		.limit(1);

	if (!referrer) {
		return service.basePriceInCents;
	}

	const [referrerPrice] = await client
		.select({ resalePriceInCents: schema.userServicePrice.resalePriceInCents })
		.from(schema.userServicePrice)
		.where(
			and(
				eq(schema.userServicePrice.userId, referrer.id),
				eq(schema.userServicePrice.serviceId, serviceId),
				eq(schema.userServicePrice.isActive, true),
			),
		)
		.limit(1);

	return referrerPrice?.resalePriceInCents ?? service.basePriceInCents;
}

/**
 * O que este usuário PAGA de fato, hoje (seção 5.7 revisada: cada indicado
 * tem um custo específico, definido por quem o indicou, em vez de um valor
 * uniforme derivado da revenda do indicador). Prioriza o `costPriceInCents`
 * já gravado na própria linha (`user_service_price`, definido diretamente por
 * quem o indicou via `setCostForReferrals`/`setPricesForUsers`); só cai no
 * fallback de `resolveCostPriceInCents` (revenda do indicador ?? preço base
 * do catálogo) quando esse usuário nunca teve preço configurado por ninguém
 * — preserva o valor real cobrado sem exigir que toda relação tenha linha.
 * Usado tanto na cobrança real (`createEnvio`) quanto no cálculo de comissão
 * (`processCommission`), pra nunca divergirem entre si.
 */
export async function resolveEffectiveCostPriceInCents(
	userId: string,
	serviceId: string,
	client: typeof db | Transaction = db,
): Promise<number> {
	const [own] = await client
		.select({ costPriceInCents: schema.userServicePrice.costPriceInCents })
		.from(schema.userServicePrice)
		.where(
			and(
				eq(schema.userServicePrice.userId, userId),
				eq(schema.userServicePrice.serviceId, serviceId),
				eq(schema.userServicePrice.isActive, true),
			),
		)
		.limit(1);

	if (own) return own.costPriceInCents;

	return resolveCostPriceInCents(userId, serviceId, client);
}
