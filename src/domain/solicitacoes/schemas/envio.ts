import { z } from "zod";

export const envioCustomerInputSchema = z.object({
	fieldValues: z.record(z.string(), z.string()),
});
export type EnvioCustomerInput = z.infer<typeof envioCustomerInputSchema>;

export const createEnvioSchema = z.object({
	serviceId: z.string().min(1, "Selecione um serviço."),
	acaoId: z.string().nullable().optional(),
	customers: z
		.array(envioCustomerInputSchema)
		.min(1, "Adicione ao menos um cliente."),
	couponCode: z.string().optional(),
	paymentMode: z.enum(["upfront", "on_success"]),
});
export type CreateEnvioInput = z.infer<typeof createEnvioSchema>;

export const customerDocumentUploadUrlSchema = z.object({
	serviceRequestId: z.string().min(1),
	customerId: z.string().min(1),
	contentType: z.string().min(1),
	fileName: z.string().min(1),
});

export const confirmCustomerDocumentUploadSchema = z.object({
	serviceRequestId: z.string().min(1),
	customerId: z.string().min(1),
	url: z.string().url(),
	name: z.string().min(1),
	mimeType: z.string().min(1),
	size: z.number().int().min(1),
});

export const processCustomerSchema = z.object({
	customerId: z.string().min(1),
	status: z.enum([
		"aguardando",
		"em_analise",
		"aprovado",
		"reprovado",
		"baixas_iniciadas",
		"baixas_completas",
		"baixas_negadas",
		"entrar_em_contato",
	]),
	observacao: z.string().optional(),
});

export const consultaPublicaSchema = z.object({
	documento: z.string().min(11, "Informe um CPF ou CNPJ válido."),
});
export type ConsultaPublicaInput = z.infer<typeof consultaPublicaSchema>;

// Estado da tabela de envios vive na URL (seção 2), não em useState — link
// compartilhável, botão voltar funciona, refresh não perde o filtro.
export const listEnviosSearchSchema = z.object({
	search: z.string().catch(""),
	status: z
		.enum([
			"all",
			"pending",
			"started",
			"processing",
			"completed",
			"cancelled",
			"rejected",
		])
		.catch("all"),
	paymentStatus: z
		.enum(["all", "pending", "confirmed", "overdue", "refunded", "failed"])
		.catch("all"),
	serviceId: z.string().catch("all"),
	page: z.number().int().min(1).catch(1),
	pageSize: z.number().int().min(1).max(100).catch(20),
});
export type ListEnviosSearch = z.infer<typeof listEnviosSearchSchema>;
