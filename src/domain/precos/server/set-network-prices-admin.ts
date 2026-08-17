import { createServerFn } from "@tanstack/react-start";
import { requirePermission } from "#/core/auth/middleware";
import { setNetworkPricesSchema } from "../schemas/preco";
import { setPricesForUsers } from "./set-network-price";

// Admin reajustando o preço de revenda de qualquer member da rede (seção
// 5.7) — individual (1 id) ou em lote (N ids), mesmo formato. Exclusivo de
// admin/seat (`rede:manage_prices`) — um member nunca define o preço de
// revenda de quem ele indicou, só o próprio (`set-my-price.ts`).
export const setNetworkPricesAdmin = createServerFn({ method: "POST" })
	.middleware([requirePermission("rede:manage_prices")])
	.validator(setNetworkPricesSchema)
	.handler(async ({ data }) =>
		setPricesForUsers(data.userIds, data.serviceId, data.resalePriceInCents),
	);
