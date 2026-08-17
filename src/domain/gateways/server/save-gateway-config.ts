import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { encryptCredentials } from "#/shared/lib/gateway-credentials";
import { generateToken } from "#/shared/lib/token";
import type { GatewayCredentials } from "../lib/types";
import { gatewayConfigInputSchema } from "../schemas/gateway-config";

/**
 * Salva (cria ou atualiza) as credenciais de um provider. Sempre zera
 * `lastTestOk` — uma credencial nova (ou só editada) precisa passar de novo
 * por `test-gateway-connection` antes de poder ser ativada
 * (`activate-gateway-config`). O `webhookSecret` só é gerado uma vez por
 * provider — reescrever a credencial não invalida o que o contratante já
 * colou no painel do gateway.
 */
export const saveGatewayConfig = createServerFn({ method: "POST" })
	.middleware([requirePermission("configuracoes:manage")])
	.validator(gatewayConfigInputSchema)
	.handler(async ({ data }) => {
		const credentials: GatewayCredentials =
			data.provider === "woovi"
				? { appId: data.appId, env: data.env }
				: { apiKey: data.apiKey, env: data.env };

		const credentialsCiphertext = await encryptCredentials(credentials);

		const [existing] = await db
			.select({ webhookSecret: schema.paymentGatewayConfig.webhookSecret })
			.from(schema.paymentGatewayConfig)
			.where(eq(schema.paymentGatewayConfig.provider, data.provider))
			.limit(1);

		const webhookSecret = existing?.webhookSecret ?? generateToken();

		await db
			.insert(schema.paymentGatewayConfig)
			.values({
				provider: data.provider,
				credentialsCiphertext,
				webhookSecret,
				lastTestOk: false,
			})
			.onConflictDoUpdate({
				target: schema.paymentGatewayConfig.provider,
				set: {
					credentialsCiphertext,
					lastTestOk: false,
					lastTestedAt: null,
				},
			});

		return { webhookSecret };
	});
