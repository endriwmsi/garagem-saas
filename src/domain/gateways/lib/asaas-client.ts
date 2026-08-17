import type {
	AsaasCredentials,
	GatewayChargeInput,
	GatewayChargeResult,
	GatewayCustomerInput,
	GatewayWebhookResult,
	PaymentGatewayClient,
} from "./types";

// Cliente da API do Asaas (https://docs.asaas.com) — confirmado contra a
// documentação atual (não por conhecimento de treino, API muda campo com
// frequência): header de auth é `access_token` (não "Bearer"), base sandbox
// é `api-sandbox.asaas.com` (produção `api.asaas.com`). Ao contrário da
// Woovi, o Asaas gera um id próprio de cobrança (`pay_...`) e não deixa
// escolher — por isso usamos `externalReference` (nosso `pixCharge.id`) pra
// casar o webhook de volta, e o QR/copia-cola do PIX é um endpoint
// separado (`GET /payments/{id}/pixQrCode`), não vem já na criação da
// cobrança.
interface AsaasCustomer {
	id: string;
}

interface AsaasPayment {
	id: string;
	status: string;
	externalReference: string | null;
}

interface AsaasPixQrCode {
	encodedImage: string;
	payload: string;
	expirationDate: string;
}

interface AsaasWebhookPayload {
	event?: string;
	payment?: { id: string };
}

// PIX no Asaas usa os mesmos status de qualquer cobrança —
// confirmado no enum `PaymentLeanGetResponsePaymentStatus` da doc atual.
// "CONFIRMED" é o pagamento reconhecido, "RECEIVED" é o valor já
// disponível — pra PIX os dois chegam praticamente juntos, tratamos ambos
// como pago.
const COMPLETED_STATUSES = new Set(["CONFIRMED", "RECEIVED"]);
const COMPLETED_EVENTS = new Set(["PAYMENT_CONFIRMED", "PAYMENT_RECEIVED"]);
// Confirmado no enum atual: um estorno TOTAL leva `payment.status` a
// "REFUNDED" (evento `PAYMENT_REFUNDED`); um estorno PARCIAL não muda o
// status do pagamento (continua CONFIRMED/RECEIVED), só aparece no array
// `refunds[]` — por isso não dá pra confirmar `refund_partial` pelo status,
// só pelo nome do evento mesmo.
const REFUNDED_EVENTS = new Set(["PAYMENT_REFUNDED"]);
const PARTIAL_REFUND_EVENTS = new Set(["PAYMENT_PARTIALLY_REFUNDED"]);

function tomorrowDate(): string {
	const date = new Date();
	date.setDate(date.getDate() + 1);
	return date.toISOString().slice(0, 10);
}

export class AsaasClient implements PaymentGatewayClient {
	private readonly baseUrl: string;

	constructor(
		private readonly credentials: AsaasCredentials,
		private readonly webhookSecret: string,
	) {
		this.baseUrl =
			credentials.env === "sandbox"
				? "https://api-sandbox.asaas.com/v3"
				: "https://api.asaas.com/v3";
	}

	private async fetch<T>(path: string, init?: RequestInit): Promise<T> {
		const url = `${this.baseUrl}${path}`;
		const method = init?.method ?? "GET";

		const response = await fetch(url, {
			...init,
			headers: {
				"Content-Type": "application/json",
				access_token: this.credentials.apiKey,
				// Obrigatório pela API do Asaas ("user_agent_not_informed" sem
				// isso) — o runtime do Worker, ao contrário do Node, não injeta
				// um User-Agent default no `fetch`.
				"User-Agent": "Abyo/1.0",
				...init?.headers,
			},
		});

		const rawBody = await response.text();

		if (!response.ok) {
			console.error("[asaas] request failed", {
				method,
				url,
				status: response.status,
				body: rawBody,
			});
			throw new Error(`Asaas API error (${response.status}): ${rawBody}`);
		}

		return JSON.parse(rawBody) as T;
	}

	async findOrCreateCustomer(
		data: GatewayCustomerInput,
	): Promise<{ providerCustomerId: string }> {
		const existing = await this.fetch<{ data: AsaasCustomer[] }>(
			`/customers?cpfCnpj=${encodeURIComponent(data.taxId)}`,
		);
		if (existing.data.length > 0) {
			return { providerCustomerId: existing.data[0].id };
		}

		const created = await this.fetch<AsaasCustomer>("/customers", {
			method: "POST",
			body: JSON.stringify({
				name: data.name,
				cpfCnpj: data.taxId,
				email: data.email,
				phone: data.phone,
			}),
		});
		return { providerCustomerId: created.id };
	}

	async createCharge(data: GatewayChargeInput): Promise<GatewayChargeResult> {
		const payment = await this.fetch<AsaasPayment>("/payments", {
			method: "POST",
			body: JSON.stringify({
				customer: data.providerCustomerId,
				billingType: "PIX",
				value: data.valueInCents / 100,
				dueDate: tomorrowDate(),
				description: data.comment,
				externalReference: data.pixChargeId,
			}),
		});

		const qrCode = await this.fetch<AsaasPixQrCode>(
			`/payments/${payment.id}/pixQrCode`,
		);

		return {
			brCode: qrCode.payload,
			qrCodeImage: `data:image/png;base64,${qrCode.encodedImage}`,
			providerChargeId: payment.id,
		};
	}

	async testConnection(): Promise<void> {
		// Chamada barata e autenticada, sem efeito colateral.
		await this.fetch("/customers?limit=1");
	}

	verifyWebhookSecret(headerValue: string | null): boolean {
		return headerValue === this.webhookSecret;
	}

	async parseWebhookPayload(
		body: unknown,
	): Promise<GatewayWebhookResult | null> {
		const payload = body as AsaasWebhookPayload;
		const paymentId = payload.payment?.id;
		const event = payload.event ?? "";

		if (!paymentId) return null;
		const isRelevant =
			COMPLETED_EVENTS.has(event) ||
			REFUNDED_EVENTS.has(event) ||
			PARTIAL_REFUND_EVENTS.has(event);
		if (!isRelevant) return null;

		// O corpo do webhook só traz `payment.id` — o `externalReference`
		// (nosso `pixChargeId`) só vem consultando a cobrança completa.
		const payment = await this.fetch<AsaasPayment>(`/payments/${paymentId}`);
		if (!payment.externalReference) return null;

		if (COMPLETED_EVENTS.has(event) && COMPLETED_STATUSES.has(payment.status)) {
			return { pixChargeId: payment.externalReference, kind: "confirmed" };
		}
		if (REFUNDED_EVENTS.has(event) && payment.status === "REFUNDED") {
			return { pixChargeId: payment.externalReference, kind: "refunded" };
		}
		if (PARTIAL_REFUND_EVENTS.has(event)) {
			return {
				pixChargeId: payment.externalReference,
				kind: "refund_partial",
			};
		}

		return null;
	}
}
