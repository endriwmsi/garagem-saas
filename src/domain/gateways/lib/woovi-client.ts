import type {
	GatewayChargeInput,
	GatewayChargeResult,
	GatewayCustomerInput,
	GatewayWebhookResult,
	PaymentGatewayClient,
	WooviCredentials,
} from "./types";

// Cliente da API da Woovi/OpenPix (https://developers.woovi.com). Validado
// contra a API real (sandbox): host cru no header Authorization (sem
// "Bearer"). A assinatura NÃO usa o mecanismo de subscription/Pix
// Automático (`PIX_RECURRING`) da Woovi — a API exige `dayGenerateCharge`
// (dia do mês, sem mês/ano) pelo menos 3 dias à frente, sempre resolvendo
// pra uma cobrança "logo", sem como adiar pro próximo ciclo; testado contra
// o ambiente real e descartado. Cobrança de assinatura é PIX avulso manual
// por ciclo, mesmo mecanismo dos envios (ver `activate-subscription.ts`).
interface WooviChargeResponse {
	correlationID: string;
	status: string;
	value: number;
	brCode: string;
	qrCodeImage: string;
	paymentLinkUrl: string;
}

interface WooviCustomerResponse {
	name: string;
	email?: string;
	phone?: string;
	taxID: { taxID: string; type: string };
	correlationID: string;
}

interface WooviChargeWebhookPayload {
	event?: string;
	charge?: { correlationID: string; status: string };
	// Presente só no payload de estorno (`pix.partial`) — ausente nos demais.
	pix?: { partial?: boolean };
}

// Confirmado contra a API real (payload de exemplo do sandbox): "COMPLETED"
// é o status de uma charge paga; "ACTIVE" é só "criada, aguardando
// pagamento" — nunca tratar "ACTIVE" como confirmação.
const COMPLETED_STATUSES = new Set(["COMPLETED"]);
const COMPLETED_EVENTS = new Set([
	"OPENPIX:CHARGE_COMPLETED",
	"OPENPIX:CHARGE_CONFIRMED",
]);
// `OPENPIX:TRANSACTION_REFUND_RECEIVED` — a doc atual da Woovi marca esse
// evento como deprecated numa página mas ainda o lista como assinável em
// outra (contradição na própria documentação, confirmado via consulta em
// 2026-08); é o único evento de estorno cujo payload documentado inclui
// `charge.correlationID` direto (os eventos mais novos de estorno,
// `PIX_TRANSACTION_REFUND_SENT_CONFIRMED`, são sobre a transação bancária,
// não expõem esse campo de forma clara). Se a Woovi remover esse evento de
// vez, isso para de disparar silenciosamente — vale checar a doc de novo se
// um estorno real não reverter a comissão.
const REFUND_EVENTS = new Set(["OPENPIX:TRANSACTION_REFUND_RECEIVED"]);

export class WooviClient implements PaymentGatewayClient {
	private readonly baseUrl: string;

	constructor(
		private readonly credentials: WooviCredentials,
		private readonly webhookSecret: string,
	) {
		this.baseUrl =
			credentials.env === "sandbox"
				? "https://api.woovi-sandbox.com/api/v1"
				: "https://api.woovi.com/api/v1";
	}

	private async fetch<T>(path: string, init?: RequestInit): Promise<T> {
		const url = `${this.baseUrl}${path}`;
		const method = init?.method ?? "GET";

		const response = await fetch(url, {
			...init,
			headers: {
				"Content-Type": "application/json",
				Authorization: this.credentials.appId,
				...init?.headers,
			},
		});

		const rawBody = await response.text();

		if (!response.ok) {
			console.error("[woovi] request failed", {
				method,
				url,
				status: response.status,
				body: rawBody,
			});
			throw new Error(`Woovi API error (${response.status}): ${rawBody}`);
		}

		return JSON.parse(rawBody) as T;
	}

	async findOrCreateCustomer(
		data: GatewayCustomerInput,
	): Promise<{ providerCustomerId: string }> {
		try {
			await this.fetch<{ customer: WooviCustomerResponse }>(
				`/customer/${data.taxId}`,
			);
			return { providerCustomerId: data.taxId };
		} catch {
			// Não encontrado (ou qualquer outro erro de leitura) — tenta criar.
		}

		await this.fetch<{ customer: WooviCustomerResponse }>("/customer", {
			method: "POST",
			body: JSON.stringify({
				name: data.name,
				taxID: data.taxId,
				email: data.email,
				phone: data.phone,
				correlationID: data.taxId,
			}),
		});
		return { providerCustomerId: data.taxId };
	}

	async createCharge(data: GatewayChargeInput): Promise<GatewayChargeResult> {
		const result = await this.fetch<{ charge: WooviChargeResponse }>(
			"/charge",
			{
				method: "POST",
				body: JSON.stringify({
					correlationID: data.pixChargeId,
					value: data.valueInCents,
					comment: data.comment,
					customer: {
						name: data.customer.name,
						taxID: data.customer.taxId,
						email: data.customer.email,
						phone: data.customer.phone,
					},
				}),
			},
		);
		return {
			brCode: result.charge.brCode,
			qrCodeImage: result.charge.qrCodeImage,
			providerChargeId: result.charge.correlationID,
		};
	}

	async testConnection(): Promise<void> {
		// Chamada barata e autenticada, sem efeito colateral — só valida que a
		// chave funciona contra o ambiente configurado.
		await this.fetch("/charge?limit=1");
	}

	verifyWebhookSecret(headerValue: string | null): boolean {
		return headerValue === this.webhookSecret;
	}

	async parseWebhookPayload(
		body: unknown,
	): Promise<GatewayWebhookResult | null> {
		const payload = body as WooviChargeWebhookPayload;
		const correlationID = payload.charge?.correlationID;
		const event = payload.event ?? "";

		if (!correlationID) return null;

		if (
			COMPLETED_EVENTS.has(event) &&
			COMPLETED_STATUSES.has(payload.charge?.status ?? "")
		) {
			return { pixChargeId: correlationID, kind: "confirmed" };
		}

		if (REFUND_EVENTS.has(event)) {
			return {
				pixChargeId: correlationID,
				kind: payload.pix?.partial ? "refund_partial" : "refunded",
			};
		}

		return null;
	}
}
