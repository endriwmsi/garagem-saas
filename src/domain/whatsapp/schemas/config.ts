import { z } from "zod";

export const whatsappProviderSchema = z.enum(["meta_cloud", "evolution"]);

export const metaCloudCredentialsSchema = z.object({
	phoneNumberId: z.string().min(1, "Informe o Phone Number ID."),
	accessToken: z.string().min(1, "Informe o access token."),
});
export type MetaCloudCredentials = z.infer<typeof metaCloudCredentialsSchema>;

export const evolutionCredentialsSchema = z.object({
	baseUrl: z.url("Informe a URL base da Evolution API."),
	apiKey: z.string().min(1, "Informe a API key."),
	instanceName: z.string().min(1, "Informe o nome da instância."),
});
export type EvolutionCredentials = z.infer<typeof evolutionCredentialsSchema>;

export const saveMetaCloudConfigSchema = z.object({
	provider: z.literal("meta_cloud"),
	credentials: metaCloudCredentialsSchema,
});

export const saveEvolutionConfigSchema = z.object({
	provider: z.literal("evolution"),
	credentials: evolutionCredentialsSchema,
});

export const saveWhatsAppConfigSchema = z.discriminatedUnion("provider", [
	saveMetaCloudConfigSchema,
	saveEvolutionConfigSchema,
]);
export type SaveWhatsAppConfigInput = z.infer<typeof saveWhatsAppConfigSchema>;

export const testConnectionSchema = z.object({
	provider: whatsappProviderSchema,
});

export const activateConfigSchema = z.object({
	provider: whatsappProviderSchema,
});

export const sendTestMessageSchema = z.object({
	to: z.string().min(8, "Informe um número válido."),
	text: z.string().min(1, "Informe uma mensagem."),
});
