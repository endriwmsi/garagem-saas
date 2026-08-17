import { eq } from "drizzle-orm";
import { db, schema } from "#/core/db";
import { decryptCredentials } from "#/shared/lib/gateway-credentials";
import { buildGatewayClient } from "./build-gateway-client";
import type { GatewayCredentials, PaymentGatewayClient } from "./types";

export interface ActiveGateway {
	provider: "woovi" | "asaas";
	client: PaymentGatewayClient;
}

/**
 * Resolve o gateway de pagamento ativo (exatamente um por vez, ver
 * `payment_gateway_config`) e instancia o client certo já com as
 * credenciais decifradas. Usado tanto na criação de cobrança
 * (`create-pix-charge.ts`, `activate-subscription.ts`) quanto no webhook
 * único de confirmação — cobre o período de transição em que o contratante
 * desativou um gateway e ainda não ativou outro.
 */
export async function getActiveGatewayClient(): Promise<ActiveGateway> {
	const [row] = await db
		.select()
		.from(schema.paymentGatewayConfig)
		.where(eq(schema.paymentGatewayConfig.active, true))
		.limit(1);

	if (!row) {
		throw new Error(
			"Nenhum gateway de pagamento configurado. Acesse Integrações e ative um gateway.",
		);
	}

	const credentials = await decryptCredentials<GatewayCredentials>(
		row.credentialsCiphertext,
	);

	return {
		provider: row.provider,
		client: buildGatewayClient(row.provider, credentials, row.webhookSecret),
	};
}
