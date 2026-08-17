import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { decryptCredentials } from "#/shared/lib/gateway-credentials";
import { buildGatewayClient } from "../lib/build-gateway-client";
import type { GatewayCredentials } from "../lib/types";
import { gatewayProviderSchema } from "../schemas/gateway-config";

/**
 * Chamada real e barata contra a API do provider (`client.testConnection`)
 * pra validar a credencial salva antes do contratante poder ativar — é o
 * "assistido" do setup. Grava o resultado (`lastTestedAt`/`lastTestOk`) no
 * mesmo provider, mesmo em caso de falha (fica visível na tela qual foi o
 * último teste).
 */
export const testGatewayConnection = createServerFn({ method: "POST" })
	.middleware([requirePermission("configuracoes:manage")])
	.validator(gatewayProviderSchema)
	.handler(async ({ data: provider }) => {
		const [row] = await db
			.select()
			.from(schema.paymentGatewayConfig)
			.where(eq(schema.paymentGatewayConfig.provider, provider))
			.limit(1);

		if (!row) {
			throw new Error("Salve as credenciais antes de testar a conexão.");
		}

		const credentials = await decryptCredentials<GatewayCredentials>(
			row.credentialsCiphertext,
		);
		const client = buildGatewayClient(provider, credentials, row.webhookSecret);

		try {
			await client.testConnection();
		} catch (error) {
			await db
				.update(schema.paymentGatewayConfig)
				.set({ lastTestedAt: new Date(), lastTestOk: false })
				.where(eq(schema.paymentGatewayConfig.id, row.id));
			throw new Error(
				error instanceof Error
					? `Falha ao conectar: ${error.message}`
					: "Falha ao conectar com o gateway.",
			);
		}

		await db
			.update(schema.paymentGatewayConfig)
			.set({ lastTestedAt: new Date(), lastTestOk: true })
			.where(eq(schema.paymentGatewayConfig.id, row.id));

		return { ok: true as const };
	});
