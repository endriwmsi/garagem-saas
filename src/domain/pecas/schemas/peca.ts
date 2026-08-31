import { z } from "zod";

export const margemTipoSchema = z.enum(["percentual", "fixo"]);

const pecaBaseSchema = z.object({
	nome: z.string().min(2, "Informe o nome da peça."),
	codigo: z.string().optional(),
	categoria: z.string().optional(),
	precoCustoCentavos: z.number().int().min(0),
	margemTipo: margemTipoSchema,
	// Basis points (1/100 de %) quando "percentual", centavos quando "fixo".
	margemValor: z.number().int().min(0),
});

export const createPecaSchema = pecaBaseSchema;
export type CreatePecaInput = z.infer<typeof createPecaSchema>;

export const updatePecaSchema = pecaBaseSchema.extend({
	id: z.string().min(1),
});
export type UpdatePecaInput = z.infer<typeof updatePecaSchema>;

export const deletePecaSchema = z.object({ id: z.string().min(1) });

export const togglePecaActiveSchema = z.object({
	id: z.string().min(1),
	isActive: z.boolean(),
});

export const listPecasSearchSchema = z.object({
	search: z.string().catch(""),
});
export type ListPecasSearch = z.infer<typeof listPecasSearchSchema>;

export const movimentacaoTipoSchema = z.enum(["entrada", "saida"]);

export const createMovimentacaoSchema = z.object({
	pecaId: z.string().min(1),
	tipo: movimentacaoTipoSchema,
	quantidade: z.number().int().min(1, "Informe uma quantidade maior que zero."),
	motivo: z.string().optional(),
});
export type CreateMovimentacaoInput = z.infer<typeof createMovimentacaoSchema>;
