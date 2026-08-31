import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { decryptCredentials } from "#/shared/lib/gateway-credentials";
import { createEvolutionClient } from "../lib/evolution-client";
import { createMetaCloudClient } from "../lib/meta-cloud-client";
import type { EvolutionCredentials, MetaCloudCredentials } from "../lib/types";
import { testConnectionSchema } from "../schemas/config";

export const testWhatsAppConnection = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("configuracoes:manage")])
	.validator(testConnectionSchema)
	.handler(async ({ data }) => {
		const [config] = await db
			.select()
			.from(schema.whatsappGatewayConfig)
			.where(eq(schema.whatsappGatewayConfig.provider, data.provider))
			.limit(1);

		if (!config) {
			throw new Error("Salve as credenciais antes de testar a conexão.");
		}

		const client =
			config.provider === "meta_cloud"
				? createMetaCloudClient(
						await decryptCredentials<MetaCloudCredentials>(
							config.credentialsCiphertext,
						),
					)
				: createEvolutionClient(
						await decryptCredentials<EvolutionCredentials>(
							config.credentialsCiphertext,
						),
					);

		const result = await client.testConnection();

		await db
			.update(schema.whatsappGatewayConfig)
			.set({ lastTestOk: result.ok, lastTestedAt: new Date() })
			.where(eq(schema.whatsappGatewayConfig.id, config.id));

		return result;
	});
