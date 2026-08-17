import { createServerFn } from "@tanstack/react-start";
import { requirePermission } from "#/core/auth/middleware";
import { setReferralCostSchema } from "../schemas/preco";
import { setCostForReferrals } from "./set-referral-cost";

// Admin sobrescrevendo o CUSTO de qualquer member da rede diretamente (seção
// 5.7) — mesmo núcleo de `setReferralCostPrice` (member/indicados diretos),
// mas sem restrição de escopo (admin pode fazer isso pra qualquer usuário, não
// só os próprios indicados diretos). Exclusivo de admin/seat
// (`rede:manage_prices`). Individual (1 id) ou em lote (N ids), mesmo formato
// de `setNetworkPricesAdmin` (que cobre a REVENDA).
export const setNetworkCostAdmin = createServerFn({ method: "POST" })
	.middleware([requirePermission("rede:manage_prices")])
	.validator(setReferralCostSchema)
	.handler(async ({ data }) =>
		setCostForReferrals(data.userIds, data.serviceId, data.costPriceInCents),
	);
