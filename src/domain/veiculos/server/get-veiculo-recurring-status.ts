import { createServerFn } from "@tanstack/react-start";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { listRecurringServiceStatuses } from "#/domain/ordens-servico/lib/recurring-service-status";

export const getVeiculoRecurringStatus = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("veiculos:read")])
	.validator((id: unknown) => (typeof id === "string" ? id : ""))
	.handler(async ({ data: veiculoId }) =>
		listRecurringServiceStatuses({ veiculoId }),
	);
