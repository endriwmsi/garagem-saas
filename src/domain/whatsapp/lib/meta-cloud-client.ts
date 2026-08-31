import type {
	MetaCloudCredentials,
	SendMessageResult,
	TestConnectionResult,
	WhatsAppClient,
} from "./types";

const GRAPH_API_VERSION = "v20.0";

/**
 * Meta Cloud API oficial — exige template pré-aprovado pra mensagem fora da
 * janela de 24h, custo por conversa. `sendFreeformMessage` só funciona
 * dentro da janela de 24h de uma conversa iniciada pelo cliente (limitação
 * da própria Meta, não deste client).
 */
export function createMetaCloudClient(
	credentials: MetaCloudCredentials,
): WhatsAppClient {
	const baseUrl = `https://graph.facebook.com/${GRAPH_API_VERSION}/${credentials.phoneNumberId}`;

	async function send(
		body: Record<string, unknown>,
	): Promise<SendMessageResult> {
		const response = await fetch(`${baseUrl}/messages`, {
			method: "POST",
			headers: {
				Authorization: `Bearer ${credentials.accessToken}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({ messaging_product: "whatsapp", ...body }),
		});

		const payload = (await response.json()) as {
			error?: { message?: string };
			messages?: Array<{ id: string }>;
		};

		if (!response.ok) {
			return {
				success: false,
				error: payload.error?.message ?? `Erro HTTP ${response.status}`,
			};
		}

		return { success: true, messageId: payload.messages?.[0]?.id };
	}

	return {
		async sendTemplateMessage({ to, templateName, variables }) {
			const parameters = variables
				? Object.values(variables).map((value) => ({
						type: "text",
						text: value,
					}))
				: [];

			return send({
				to,
				type: "template",
				template: {
					name: templateName,
					language: { code: "pt_BR" },
					components: parameters.length
						? [{ type: "body", parameters }]
						: undefined,
				},
			});
		},

		async sendFreeformMessage({ to, text }) {
			return send({ to, type: "text", text: { body: text } });
		},

		async testConnection(): Promise<TestConnectionResult> {
			const response = await fetch(
				`${baseUrl}?fields=id,display_phone_number`,
				{
					headers: { Authorization: `Bearer ${credentials.accessToken}` },
				},
			);

			const payload = (await response.json()) as {
				error?: { message?: string };
				display_phone_number?: string;
			};

			if (!response.ok) {
				return {
					ok: false,
					message: payload.error?.message ?? `Erro HTTP ${response.status}`,
				};
			}

			return {
				ok: true,
				message: payload.display_phone_number
					? `Conectado — número ${payload.display_phone_number}.`
					: "Conectado.",
			};
		},
	};
}
