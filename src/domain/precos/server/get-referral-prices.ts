import { and, asc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db, schema } from "#/core/db";

// Mesma query de `get-network-prices.ts` (ver comentário lá — evita N+1 de
// `resolveEffectiveCostPriceInCents` por usuário), escopada aos indicados
// diretos do member logado. Como o referrer de todo mundo aqui é sempre o
// próprio `context.user`, não precisa de self-join pro indicador — só o join
// de "minha revenda própria" (`ownPrice`) por usuário. Em arquivo próprio
// (não junto de `list-referral-prices.ts`) pelo mesmo motivo: evitar vazar
// código server-only pro bundle do client.
const ownPrice = alias(schema.userServicePrice, "own_price");

export async function getReferralPrices(
	userId: string,
	referralCode: string,
	serviceId: string,
) {
	const [service] = await db
		.select({ basePriceInCents: schema.services.basePriceInCents })
		.from(schema.services)
		.where(eq(schema.services.id, serviceId))
		.limit(1);

	if (!service) {
		throw new Error("Serviço não encontrado.");
	}

	// Só usado como fallback pra indicado que ainda não tem custo próprio
	// configurado (nunca "zera" o preço: cai no que eu mesmo pago, senão no
	// preço base do catálogo) — cada indicado configurado tem seu PRÓPRIO
	// custo, não deriva mais de um valor uniforme (seção 5.7 revisada).
	const [myPrice] = await db
		.select({ resalePriceInCents: schema.userServicePrice.resalePriceInCents })
		.from(schema.userServicePrice)
		.where(
			and(
				eq(schema.userServicePrice.userId, userId),
				eq(schema.userServicePrice.serviceId, serviceId),
				eq(schema.userServicePrice.isActive, true),
			),
		)
		.limit(1);

	const fallbackCostPriceInCents =
		myPrice?.resalePriceInCents ?? service.basePriceInCents;

	const rows = await db
		.select({
			userId: schema.user.id,
			name: schema.user.name,
			email: schema.user.email,
			ownCostPriceInCents: ownPrice.costPriceInCents,
			ownResalePriceInCents: ownPrice.resalePriceInCents,
			ownPriceId: ownPrice.id,
		})
		.from(schema.user)
		.leftJoin(
			ownPrice,
			and(
				eq(ownPrice.userId, schema.user.id),
				eq(ownPrice.serviceId, serviceId),
				eq(ownPrice.isActive, true),
			),
		)
		.where(
			and(
				eq(schema.user.referredBy, referralCode),
				eq(schema.user.accountType, "member"),
			),
		)
		.orderBy(asc(schema.user.name));

	return rows.map((row) => {
		const costPriceInCents =
			row.ownCostPriceInCents ?? fallbackCostPriceInCents;
		return {
			userId: row.userId,
			name: row.name,
			email: row.email,
			costPriceInCents,
			resalePriceInCents: row.ownResalePriceInCents ?? costPriceInCents,
			isConfigured: row.ownPriceId !== null,
		};
	});
}
