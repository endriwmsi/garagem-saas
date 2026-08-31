export interface SendMessageResult {
	success: boolean;
	messageId?: string;
	error?: string;
}

export interface TestConnectionResult {
	ok: boolean;
	message: string;
}

/**
 * Abstração de provider de WhatsApp — `create-ordem-servico`/automações
 * (Fase 10) só conhecem esta interface, nunca o provider concreto.
 * Resolvida em runtime por `get-active-whatsapp-client.ts`.
 */
export interface WhatsAppClient {
	sendTemplateMessage(params: {
		to: string;
		templateName: string;
		variables?: Record<string, string>;
	}): Promise<SendMessageResult>;

	sendFreeformMessage(params: {
		to: string;
		text: string;
	}): Promise<SendMessageResult>;

	testConnection(): Promise<TestConnectionResult>;
}

export interface MetaCloudCredentials {
	phoneNumberId: string;
	accessToken: string;
}

export interface EvolutionCredentials {
	baseUrl: string;
	apiKey: string;
	instanceName: string;
}
