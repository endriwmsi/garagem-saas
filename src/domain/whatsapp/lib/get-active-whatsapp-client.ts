import { eq } from "drizzle-orm";
import { db, schema } from "#/core/db";
import { decryptCredentials } from "#/shared/lib/gateway-credentials";
import { createEvolutionClient } from "./evolution-client";
import { createMetaCloudClient } from "./meta-cloud-client";
import type {
	EvolutionCredentials,
	MetaCloudCredentials,
	WhatsAppClient,
} from "./types";

/**
 * Resolve o `WhatsAppClient` do provider ativo em runtime — cobre a janela
 * de transição entre desativar um provider e ativar outro com um erro
 * claro, em vez de deixar quem chamar tomar um erro genérico de "undefined".
 */
export async function getActiveWhatsAppClient(): Promise<WhatsAppClient> {
	const [config] = await db
		.select()
		.from(schema.whatsappGatewayConfig)
		.where(eq(schema.whatsappGatewayConfig.active, true))
		.limit(1);

	if (!config) {
		throw new Error(
			"Nenhum provider de WhatsApp ativo. Configure em /integracoes.",
		);
	}

	if (config.provider === "meta_cloud") {
		const credentials = await decryptCredentials<MetaCloudCredentials>(
			config.credentialsCiphertext,
		);
		return createMetaCloudClient(credentials);
	}

	const credentials = await decryptCredentials<EvolutionCredentials>(
		config.credentialsCiphertext,
	);
	return createEvolutionClient(credentials);
}
