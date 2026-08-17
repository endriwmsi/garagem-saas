import { createServerFn } from "@tanstack/react-start";
import { requirePermission } from "#/core/auth/middleware";
import { listNetworkPricesSchema } from "../schemas/preco";
import { getNetworkPrices } from "./get-network-prices";

// Leitura fica sob `rede:read` (mesma permissão da árvore completa), editar
// exige `rede:manage_prices` (ver `set-network-prices-admin.ts`). Query de
// verdade mora em `get-network-prices.ts`, em arquivo próprio — ver comentário
// lá sobre por que não pode coexistir com o `createServerFn` no mesmo módulo.
export const listNetworkPrices = createServerFn({ method: "GET" })
	.middleware([requirePermission("rede:read")])
	.validator(listNetworkPricesSchema)
	.handler(async ({ data }) => getNetworkPrices(data.serviceId));
