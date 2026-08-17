import { createServerFn } from "@tanstack/react-start";
import { and, asc, eq, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

// Mesmo self-join de `get-network-prices.ts`/`get-referral-prices.ts` (ver
// comentário lá) — evita N+1 de `resolveCostPriceInCents` (até 4 SELECTs por
// serviço via `Promise.all`); com dezenas de serviços ativos isso estourava
// o limite de subrequests do Worker em produção e a tabela voltava vazia sem
// erro visível.
const referrerPrice = alias(schema.userServicePrice, "referrer_price");
const ownPrice = alias(schema.userServicePrice, "own_price");

export const getMyPrices = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.handler(async ({ context }) => {
		if (context.user.accountType !== "member") {
			throw new Error("Apenas members configuram preço de revenda.");
		}

		const [member] = await db
			.select({ referredBy: schema.user.referredBy })
			.from(schema.user)
			.where(eq(schema.user.id, context.user.id))
			.limit(1);

		let referrerId: string | null = null;
		if (member?.referredBy) {
			const [referrerRow] = await db
				.select({ id: schema.user.id })
				.from(schema.user)
				.where(eq(schema.user.referralCode, member.referredBy))
				.limit(1);
			referrerId = referrerRow?.id ?? null;
		}

		const rows = await db
			.select({
				serviceId: schema.services.id,
				serviceTitle: schema.services.title,
				basePriceInCents: schema.services.basePriceInCents,
				referrerResalePriceInCents: referrerPrice.resalePriceInCents,
				ownCostPriceInCents: ownPrice.costPriceInCents,
				ownResalePriceInCents: ownPrice.resalePriceInCents,
				ownPriceId: ownPrice.id,
			})
			.from(schema.services)
			.leftJoin(
				referrerPrice,
				and(
					referrerId ? eq(referrerPrice.userId, referrerId) : sql`false`,
					eq(referrerPrice.serviceId, schema.services.id),
					eq(referrerPrice.isActive, true),
				),
			)
			.leftJoin(
				ownPrice,
				and(
					eq(ownPrice.userId, context.user.id),
					eq(ownPrice.serviceId, schema.services.id),
					eq(ownPrice.isActive, true),
				),
			)
			.where(eq(schema.services.isActive, true))
			.orderBy(asc(schema.services.order));

		return rows.map((row) => {
			// Custo real gravado na própria linha (definido por quem me indicou,
			// específico pra mim) tem prioridade — só cai no derivado da revenda
			// do indicador quando ninguém nunca configurou nada.
			const fallbackCostPriceInCents =
				row.referrerResalePriceInCents ?? row.basePriceInCents;
			const costPriceInCents =
				row.ownCostPriceInCents ?? fallbackCostPriceInCents;

			return {
				serviceId: row.serviceId,
				serviceTitle: row.serviceTitle,
				costPriceInCents,
				resalePriceInCents: row.ownResalePriceInCents ?? costPriceInCents,
				isConfigured: row.ownPriceId !== null,
			};
		});
	});
