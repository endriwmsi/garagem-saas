import { z } from "zod";

// Estado da tabela de fichas vive na URL (seção 2), não em useState — link
// compartilhável, botão voltar funciona, refresh não perde o filtro.
export const listFichasSearchSchema = z.object({
	search: z.array(z.string()).catch([]),
	// Telas que restringem o filtro a documento/parceiro (ex:
	// gerenciar-acoes/$acaoId, onde nome de cliente é ruído — best-effort,
	// nem sempre preenchido) passam `false`; default `true` preserva o
	// comportamento de busca ampla de /gerenciar-clientes.
	matchCustomerName: z.boolean().catch(true),
	status: z
		.enum([
			"all",
			"aguardando",
			"em_analise",
			"aprovado",
			"reprovado",
			"baixas_iniciadas",
			"baixas_completas",
			"baixas_negadas",
			"entrar_em_contato",
		])
		.catch("all"),
	acaoId: z.string().catch("all"),
	serviceId: z.string().catch("all"),
	partnerId: z.string().catch("all"),
	sort: z.enum(["name_asc", "name_desc", "created_desc"]).catch("name_asc"),
	page: z.number().int().min(1).catch(1),
	pageSize: z.number().int().min(1).max(100).catch(20),
});
export type ListFichasSearch = z.infer<typeof listFichasSearchSchema>;

export const getFichasForExtractionSchema = z.object({
	serviceId: z.string().min(1),
	customerIds: z.array(z.string().min(1)).min(1),
});
export type GetFichasForExtractionInput = z.infer<
	typeof getFichasForExtractionSchema
>;

export const markFichasExtractedSchema = z.object({
	serviceId: z.string().min(1),
	customerIds: z.array(z.string().min(1)).min(1),
});

export const updateFichaStatusSchema = z.object({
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
});
export type UpdateFichaStatusInput = z.infer<typeof updateFichaStatusSchema>;

export const bulkUpdateFichaStatusSchema = z.object({
	customerIds: z.array(z.string().min(1)).min(1),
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
});
export type BulkUpdateFichaStatusInput = z.infer<
	typeof bulkUpdateFichaStatusSchema
>;

// Schema de search reduzido pra telas que já travam acaoId fora da URL (ex:
// gerenciar-acoes/$acaoId) — evita poluir a URL com parâmetros que a tela não
// expõe controle nenhum (sort, partnerId, acaoId).
export const listAcaoFichasSearchSchema = z.object({
	search: z.string().catch(""),
	status: listFichasSearchSchema.shape.status,
	serviceId: listFichasSearchSchema.shape.serviceId,
	page: listFichasSearchSchema.shape.page,
	pageSize: listFichasSearchSchema.shape.pageSize,
});
export type ListAcaoFichasSearch = z.infer<typeof listAcaoFichasSearchSchema>;
