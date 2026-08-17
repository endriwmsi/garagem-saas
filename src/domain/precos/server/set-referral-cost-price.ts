import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { isServiceAllowedForPlan } from "#/domain/servicos/server/service-plan-access";
import { setReferralCostSchema } from "../schemas/preco";
import { setCostForReferrals } from "./set-referral-cost";

// Um member define quanto CADA um dos próprios indicados diretos paga pelo
// serviço (seção 5.7 revisada) — preço específico por indicado, individual
// (1 id) ou em lote (N ids, mesmo valor pra todos de uma vez). Nunca define
// o preço de REVENDA de quem indicou (decisão de cada um, quando ELE loga e
// define o custo dos PRÓPRIOS indicados) — só o custo que os indicados dele
// pagam. Nunca confia no client: sempre confere `referredBy` contra o banco.
export const setReferralCostPrice = createServerFn({ method: "POST" })
	.middleware([authMiddleware])
	.validator(setReferralCostSchema)
	.handler(async ({ data, context }) => {
		if (context.user.accountType !== "member") {
			throw new Error("Apenas members gerenciam preço dos indicados.");
		}

		const [callerPlan] = await db
			.select({
				planId: schema.plan.id,
				allowsReferralPricing: schema.plan.allowsReferralPricing,
			})
			.from(schema.subscription)
			.innerJoin(schema.plan, eq(schema.subscription.planId, schema.plan.id))
			.where(eq(schema.subscription.userId, context.user.id))
			.limit(1);

		if (!callerPlan?.allowsReferralPricing) {
			throw new Error(
				"Seu plano atual não permite gerenciar o preço dos seus indicados.",
			);
		}

		const [service] = await db
			.select({
				id: schema.services.id,
				availableToAllPlans: schema.services.availableToAllPlans,
			})
			.from(schema.services)
			.where(eq(schema.services.id, data.serviceId))
			.limit(1);

		if (!service) {
			throw new Error("Serviço não encontrado.");
		}

		const allowedForPlan = await isServiceAllowedForPlan(
			service,
			callerPlan.planId,
		);
		if (!allowedForPlan) {
			throw new Error("Este serviço não está disponível no seu plano atual.");
		}

		const directReferrals = await db
			.select({ id: schema.user.id })
			.from(schema.user)
			.where(eq(schema.user.referredBy, context.user.referralCode));

		const allowedIds = new Set(directReferrals.map((referral) => referral.id));
		const disallowed = data.userIds.filter((id) => !allowedIds.has(id));

		if (disallowed.length > 0) {
			throw new Error(
				"Você só pode gerenciar o preço dos seus indicados diretos.",
			);
		}

		return setCostForReferrals(
			data.userIds,
			data.serviceId,
			data.costPriceInCents,
		);
	});
