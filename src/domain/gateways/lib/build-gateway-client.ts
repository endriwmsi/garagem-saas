import { AsaasClient } from "./asaas-client";
import type {
	AsaasCredentials,
	GatewayCredentials,
	PaymentGatewayClient,
	WooviCredentials,
} from "./types";
import { WooviClient } from "./woovi-client";

export function buildGatewayClient(
	provider: "woovi" | "asaas",
	credentials: GatewayCredentials,
	webhookSecret: string,
): PaymentGatewayClient {
	if (provider === "woovi") {
		return new WooviClient(credentials as WooviCredentials, webhookSecret);
	}
	return new AsaasClient(credentials as AsaasCredentials, webhookSecret);
}
