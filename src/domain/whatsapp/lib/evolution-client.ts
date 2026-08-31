import type {
	EvolutionCredentials,
	SendMessageResult,
	TestConnectionResult,
	WhatsAppClient,
} from "./types";

/**
 * Evolution API (não-oficial, self-hosted) — sem exigência de template,
 * envia texto livre a qualquer momento. Risco: número pode ser banido pelo
 * WhatsApp por uso não-oficial — UI de `/integracoes` precisa deixar isso
 * explícito antes de ativar.
 */
export function createEvolutionClient(
	credentials: EvolutionCredentials,
): WhatsAppClient {
	const baseUrl = credentials.baseUrl.replace(/\/$/, "");

	async function post(path: string, body: unknown): Promise<Response> {
		return fetch(`${baseUrl}${path}`, {
			method: "POST",
			headers: {
				apikey: credentials.apiKey,
				"Content-Type": "application/json",
			},
			body: JSON.stringify(body),
		});
	}

	async function sendText(
		to: string,
		text: string,
	): Promise<SendMessageResult> {
		const response = await post(
			`/message/sendText/${credentials.instanceName}`,
			{ number: to, text },
		);

		const payload = (await response.json()) as {
			key?: { id?: string };
			message?: string;
		};

		if (!response.ok) {
			return {
				success: false,
				error: payload.message ?? `Erro HTTP ${response.status}`,
			};
		}

		return { success: true, messageId: payload.key?.id };
	}

	return {
		// Evolution não distingue template de texto livre — sem exigência de
		// pré-aprovação, então "template" aqui vira só a mensagem final já
		// montada (a automação, Fase 10, monta o texto antes de chamar).
		async sendTemplateMessage({ to, templateName, variables }) {
			const filled = Object.entries(variables ?? {}).reduce(
				(text, [key, value]) => text.replaceAll(`{{${key}}}`, value),
				templateName,
			);
			return sendText(to, filled);
		},

		async sendFreeformMessage({ to, text }) {
			return sendText(to, text);
		},

		async testConnection(): Promise<TestConnectionResult> {
			const response = await fetch(
				`${baseUrl}/instance/connectionState/${credentials.instanceName}`,
				{ headers: { apikey: credentials.apiKey } },
			);

			if (!response.ok) {
				return { ok: false, message: `Erro HTTP ${response.status}` };
			}

			const payload = (await response.json()) as {
				instance?: { state?: string };
			};
			const state = payload.instance?.state;

			if (state !== "open") {
				return {
					ok: false,
					message: `Instância não conectada (estado: ${state ?? "desconhecido"}). Escaneie o QR code no painel da Evolution.`,
				};
			}

			return { ok: true, message: "Conectado." };
		},
	};
}
