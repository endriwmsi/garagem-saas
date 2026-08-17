import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { gatewayProviderSchema } from "../schemas/gateway-config";

/**
 * Desativa um gateway sem ativar outro no lugar — ao contrário de
 * `activate-gateway-config.ts` (que sempre desativa o anterior como parte de
 * ativar um novo), esta é a única forma de deixar a instalação sem nenhum
 * gateway ativo (ex.: contratante desligando o switch na tela `/integracoes`
 * antes de configurar o próximo). `create-pix-charge.ts`/
 * `activate-subscription.ts` já tratam esse estado ("nenhum gateway
 * configurado") com erro claro via `getActiveGatewayClient`.
 */
export const deactivateGatewayConfig = createServerFn({ method: "POST" })
	.middleware([requirePermission("configuracoes:manage")])
	.validator(gatewayProviderSchema)
	.handler(async ({ data: provider, context }) => {
		await db
			.update(schema.paymentGatewayConfig)
			.set({ active: false })
			.where(eq(schema.paymentGatewayConfig.provider, provider));

		await logAudit({
			userId: context.user.id,
			action: "configuracoes:manage",
			resource: "payment_gateway_config",
			resourceId: provider,
			metadata: { deactivatedProvider: provider },
		});

		return { success: true as const };
	});
