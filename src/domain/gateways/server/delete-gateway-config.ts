import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { gatewayProviderSchema } from "../schemas/gateway-config";

/**
 * Remove a config de um provider — só se ele não estiver ativo (desativar é
 * uma ação separada, `activate-gateway-config` de outro provider).
 */
export const deleteGatewayConfig = createServerFn({ method: "POST" })
	.middleware([requirePermission("configuracoes:manage")])
	.validator(gatewayProviderSchema)
	.handler(async ({ data: provider }) => {
		const [row] = await db
			.select({ active: schema.paymentGatewayConfig.active })
			.from(schema.paymentGatewayConfig)
			.where(eq(schema.paymentGatewayConfig.provider, provider))
			.limit(1);

		if (row?.active) {
			throw new Error(
				"Ative outro gateway antes de excluir este — não é possível ficar sem nenhum configurado enquanto ele está em uso.",
			);
		}

		await db
			.delete(schema.paymentGatewayConfig)
			.where(eq(schema.paymentGatewayConfig.provider, provider));

		return { success: true as const };
	});
