import { z } from "zod";

const gatewayEnvSchema = z.enum(["sandbox", "production"]);

export const wooviConfigInputSchema = z.object({
	provider: z.literal("woovi"),
	appId: z.string().min(1, "Informe o App ID da Woovi."),
	env: gatewayEnvSchema,
});

export const asaasConfigInputSchema = z.object({
	provider: z.literal("asaas"),
	apiKey: z.string().min(1, "Informe a chave de API do Asaas."),
	env: gatewayEnvSchema,
});

export const gatewayConfigInputSchema = z.discriminatedUnion("provider", [
	wooviConfigInputSchema,
	asaasConfigInputSchema,
]);

export type GatewayConfigInput = z.infer<typeof gatewayConfigInputSchema>;

export const gatewayProviderSchema = z.enum(["woovi", "asaas"]);
