import { z } from "zod";

export const createAssociacaoSchema = z.object({
	nome: z.string().min(2, "Informe o nome da associação."),
	cnpj: z.string().length(14, "CNPJ deve ter 14 dígitos (só números)."),
});
export type CreateAssociacaoInput = z.infer<typeof createAssociacaoSchema>;

export const updateAssociacaoSchema = createAssociacaoSchema.extend({
	id: z.string().min(1),
});
export type UpdateAssociacaoInput = z.infer<typeof updateAssociacaoSchema>;

export const deleteAssociacaoSchema = z.object({
	id: z.string().min(1),
});
