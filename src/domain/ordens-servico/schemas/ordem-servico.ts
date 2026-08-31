import { z } from "zod";

export const itemServicoInputSchema = z.object({
	servicoId: z.string().min(1),
	// Preço pode ser sobrescrito por OS — quando ausente, o servidor usa o
	// preço base do catálogo (Fase 2). Ignorado quando `minutosTrabalhados`
	// vem preenchido — nesse caso o preço é sempre calculado a partir do
	// valor da hora trabalhada da instalação.
	precoCentavos: z.number().int().min(0).optional(),
	// Cobrança por tempo trabalhado — quando presente, o servidor recalcula
	// `precoCentavos` a partir de `instanceSettings.valorHoraCentavos`,
	// nunca aceita o preço pronto do client.
	minutosTrabalhados: z.number().int().min(1).optional(),
});
export type ItemServicoInput = z.infer<typeof itemServicoInputSchema>;

export const itemPecaInputSchema = z.object({
	pecaId: z.string().min(1),
	quantidade: z.number().int().min(1),
});
export type ItemPecaInput = z.infer<typeof itemPecaInputSchema>;

const ordemServicoBaseSchema = z.object({
	clienteId: z.string().min(1, "Selecione um cliente."),
	veiculoId: z.string().min(1, "Selecione um veículo."),
	mecanicoResponsavelId: z.string().optional(),
	diagnostico: z.string().optional(),
	descricaoAprovacao: z.string().optional(),
	prazoEstimado: z.string().optional(),
	itensServico: z.array(itemServicoInputSchema),
	itensPeca: z.array(itemPecaInputSchema),
});

export const createOrdemServicoSchema = ordemServicoBaseSchema;
export type CreateOrdemServicoInput = z.infer<typeof createOrdemServicoSchema>;

export const updateOrdemServicoSchema = ordemServicoBaseSchema.extend({
	id: z.string().min(1),
});
export type UpdateOrdemServicoInput = z.infer<typeof updateOrdemServicoSchema>;

export const updateEstagioSchema = z.object({
	id: z.string().min(1),
	estagioId: z.string().min(1),
});

export const avancarEtapaKioskSchema = z.object({
	ordemServicoId: z.string().min(1),
	funcionarioId: z.string().min(1),
	pin: z.string().regex(/^\d{4,6}$/, "PIN deve ter de 4 a 6 dígitos."),
});
export type AvancarEtapaKioskInput = z.infer<typeof avancarEtapaKioskSchema>;

export const listOrdensServicoSearchSchema = z.object({
	search: z.string().catch(""),
	veiculoId: z.string().optional(),
});
export type ListOrdensServicoSearch = z.infer<
	typeof listOrdensServicoSearchSchema
>;
