import { z } from "zod";

export const createEstagioSchema = z.object({
	nome: z.string().min(1, "Informe o nome do estágio."),
	cor: z
		.string()
		.regex(/^#[0-9a-fA-F]{6}$/, "Use uma cor hexadecimal, ex: #3b82f6."),
});
export type CreateEstagioInput = z.infer<typeof createEstagioSchema>;

export const updateEstagioFunilSchema = createEstagioSchema.extend({
	id: z.string().min(1),
});
export type UpdateEstagioFunilInput = z.infer<typeof updateEstagioFunilSchema>;

export const deleteEstagioSchema = z.object({ id: z.string().min(1) });

export const reorderEstagiosSchema = z.object({
	order: z.array(z.object({ id: z.string(), ordem: z.number().int() })),
});
