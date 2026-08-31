import { createServerFn } from "@tanstack/react-start";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

// Nunca devolve `credentialsCiphertext` — só o suficiente pra UI mostrar
// status (ativo, testado, quando).
export const getWhatsAppConfigStatus = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("configuracoes:manage")])
	.handler(async () => {
		const configs = await db
			.select({
				id: schema.whatsappGatewayConfig.id,
				provider: schema.whatsappGatewayConfig.provider,
				active: schema.whatsappGatewayConfig.active,
				lastTestOk: schema.whatsappGatewayConfig.lastTestOk,
				lastTestedAt: schema.whatsappGatewayConfig.lastTestedAt,
			})
			.from(schema.whatsappGatewayConfig);

		return configs;
	});
