import { and, asc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db, schema } from "#/core/db";

// Mesmo self-join de `list-members.ts` (referredBy guarda o referralCode de
// quem indicou, não um id) + 2 joins em `user_service_price` (preço do
// indicador = meu custo; preço próprio = minha revenda) — tudo numa query só.
// Antes disso era `Promise.all` chamando `resolveCostPriceInCents` (até 4
// SELECTs) por member; com dezenas de members isso estourava o limite de
// subrequests do Worker em produção e a lista voltava vazia sem erro visível
// (a call inteira rejeitava, e o client não tinha tratamento de erro).
//
// Em arquivo próprio (não junto de `list-network-prices.ts`) de propósito:
// um `createServerFn` dividindo o mesmo módulo com uma função plain confunde
// o split cliente/servidor do TanStack Start — o código server-only (db,
// schema, `requireEnv`) acabava vazando pro bundle do client.
const referrer = alias(schema.user, "referrer");
const referrerPrice = alias(schema.userServicePrice, "referrer_price");
const ownPrice = alias(schema.userServicePrice, "own_price");

export async function getNetworkPrices(serviceId: string) {
	const [service] = await db
		.select({ basePriceInCents: schema.services.basePriceInCents })
		.from(schema.services)
		.where(eq(schema.services.id, serviceId))
		.limit(1);

	if (!service) {
		throw new Error("Serviço não encontrado.");
	}

	const rows = await db
		.select({
			userId: schema.user.id,
			name: schema.user.name,
			email: schema.user.email,
			referrerResalePriceInCents: referrerPrice.resalePriceInCents,
			ownCostPriceInCents: ownPrice.costPriceInCents,
			ownResalePriceInCents: ownPrice.resalePriceInCents,
			ownPriceId: ownPrice.id,
		})
		.from(schema.user)
		.leftJoin(referrer, eq(referrer.referralCode, schema.user.referredBy))
		.leftJoin(
			referrerPrice,
			and(
				eq(referrerPrice.userId, referrer.id),
				eq(referrerPrice.serviceId, serviceId),
				eq(referrerPrice.isActive, true),
			),
		)
		.leftJoin(
			ownPrice,
			and(
				eq(ownPrice.userId, schema.user.id),
				eq(ownPrice.serviceId, serviceId),
				eq(ownPrice.isActive, true),
			),
		)
		.where(eq(schema.user.accountType, "member"))
		.orderBy(asc(schema.user.name));

	return rows.map((row) => {
		// Custo real gravado na própria linha tem prioridade — cada indicado
		// pode ter um custo específico definido por quem o indicou (seção 5.7
		// revisada); só cai no valor derivado da revenda do indicador quando
		// ninguém nunca configurou nada pra esse usuário.
		const fallbackCostPriceInCents =
			row.referrerResalePriceInCents ?? service.basePriceInCents;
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
