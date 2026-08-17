// Contrato comum a qualquer gateway de pagamento (PIX) plugável — Woovi e
// Asaas hoje, extensível a outros depois. `create-pix-charge.ts`,
// `activate-subscription.ts` e o webhook único
// (`routes/api/webhooks/payments`) só conhecem esta interface, nunca o
// provider concreto por trás.

export interface GatewayCustomerInput {
	name: string;
	taxId: string;
	email?: string;
	phone?: string;
}

export interface GatewayChargeInput {
	pixChargeId: string;
	providerCustomerId: string;
	valueInCents: number;
	comment?: string;
	customer: GatewayCustomerInput;
}

export interface GatewayChargeResult {
	brCode: string;
	qrCodeImage: string;
	providerChargeId: string;
}

export type GatewayWebhookKind = "confirmed" | "refunded" | "refund_partial";

export interface GatewayWebhookResult {
	pixChargeId: string;
	kind: GatewayWebhookKind;
}

export interface PaymentGatewayClient {
	/**
	 * Sem persistência de id — resolve por GET no documento (taxId) a cada
	 * chamada, cria só se não achar. Ver decisão em
	 * `.claude/plans/sprightly-marinating-comet.md`.
	 */
	findOrCreateCustomer(
		data: GatewayCustomerInput,
	): Promise<{ providerCustomerId: string }>;
	createCharge(data: GatewayChargeInput): Promise<GatewayChargeResult>;
	/**
	 * Chamada barata e autenticada contra a API real do provider, sem efeito
	 * colateral — usada por `test-gateway-connection.ts` pra validar a chave
	 * antes do contratante conseguir ativar. Lança erro com mensagem clara em
	 * caso de falha (chave inválida, ambiente errado, etc.).
	 */
	testConnection(): Promise<void>;
	verifyWebhookSecret(headerValue: string | null): boolean;
	/**
	 * `null` = payload não é de confirmação/estorno de pagamento que a gente
	 * trate (ignorar, 200 mesmo assim). `kind: "refund_partial"` nunca reverte
	 * comissão automaticamente (ver `reverse-commission.ts`) — só o valor
	 * total pode ter sido estornado parcialmente, reverter o valor cheio da
	 * comissão seria errado. Assíncrono porque o Asaas só manda `payment.id`
	 * no corpo do webhook — resolver o `pixChargeId` (nosso
	 * `externalReference`) exige um `GET /v3/payments/{id}` extra; a Woovi
	 * resolve sem chamada nenhuma (`correlationID` já vem no próprio payload).
	 */
	parseWebhookPayload(body: unknown): Promise<GatewayWebhookResult | null>;
}

export interface WooviCredentials {
	appId: string;
	env: "sandbox" | "production";
}

export interface AsaasCredentials {
	apiKey: string;
	env: "sandbox" | "production";
}

export type GatewayCredentials = WooviCredentials | AsaasCredentials;
