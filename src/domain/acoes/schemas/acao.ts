import { z } from "zod";

export const orgaoStatusSchema = z.enum([
	"aguardando_baixas",
	"baixas_iniciadas",
	"baixas_completas",
]);

export const createAcaoSchema = z.object({
	nome: z.string().min(2, "Informe o nome da ação."),
	dataInicio: z.string().nullable().optional(),
	dataFim: z.string().nullable().optional(),
	responsavel: z.string().optional(),
	custoProcesso: z.number().int().min(0).nullable().optional(),
	visivel: z.boolean(),
	permiteEnvios: z.boolean(),
	statusSpc: orgaoStatusSchema,
	statusBoaVista: orgaoStatusSchema,
	statusSerasa: orgaoStatusSchema,
	statusCenprotNacional: orgaoStatusSchema,
	statusCenprotSp: orgaoStatusSchema,
});
export type CreateAcaoInput = z.infer<typeof createAcaoSchema>;

export const updateAcaoSchema = createAcaoSchema.extend({
	id: z.string().min(1),
});
export type UpdateAcaoInput = z.infer<typeof updateAcaoSchema>;

export const deleteAcaoSchema = z.object({ id: z.string().min(1) });
