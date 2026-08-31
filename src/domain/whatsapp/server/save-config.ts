import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { encryptCredentials } from "#/shared/lib/gateway-credentials";
import { saveWhatsAppConfigSchema } from "../schemas/config";

/**
 * Upsert por provider — nunca ativa sozinho (isso é `activate-config.ts`,
 * só depois de um teste de conexão OK). Salvar credenciais novas reseta
 * `lastTestOk` pra `false`: credencial trocada precisa ser testada de novo
 * antes de poder ser ativada.
 */
export const saveWhatsAppConfig = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("configuracoes:manage")])
	.validator(saveWhatsAppConfigSchema)
	.handler(async ({ data }) => {
		const credentialsCiphertext = await encryptCredentials(data.credentials);

		const [existing] = await db
			.select({ id: schema.whatsappGatewayConfig.id })
			.from(schema.whatsappGatewayConfig)
			.where(eq(schema.whatsappGatewayConfig.provider, data.provider))
			.limit(1);

		if (existing) {
			const [config] = await db
				.update(schema.whatsappGatewayConfig)
				.set({ credentialsCiphertext, lastTestOk: false, lastTestedAt: null })
				.where(eq(schema.whatsappGatewayConfig.id, existing.id))
				.returning();
			return config;
		}

		const [config] = await db
			.insert(schema.whatsappGatewayConfig)
			.values({
				provider: data.provider,
				credentialsCiphertext,
				active: false,
				lastTestOk: false,
			})
			.returning();

		return config;
	});
