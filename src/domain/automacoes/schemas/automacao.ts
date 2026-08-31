import { z } from "zod";

export const automacaoTipoSchema = z.enum(["estagio", "aniversario"]);

const automacaoBaseSchema = z.object({
	tipo: automacaoTipoSchema,
	estagioId: z.string().optional(),
	templateMensagem: z.string().min(1, "Informe o texto da mensagem."),
	ativo: z.boolean(),
});

function requireEstagioForTipoEstagio<
	T extends z.ZodType<{ tipo: string; estagioId?: string }>,
>(schema: T) {
	return schema.refine(
		(data) => data.tipo !== "estagio" || Boolean(data.estagioId),
		{
			message: "Selecione o estágio que dispara esta automação.",
			path: ["estagioId"],
		},
	);
}

export const createAutomacaoSchema =
	requireEstagioForTipoEstagio(automacaoBaseSchema);
export type CreateAutomacaoInput = z.infer<typeof createAutomacaoSchema>;

export const updateAutomacaoSchema = requireEstagioForTipoEstagio(
	automacaoBaseSchema.extend({ id: z.string().min(1) }),
);
export type UpdateAutomacaoInput = z.infer<typeof updateAutomacaoSchema>;

export const deleteAutomacaoSchema = z.object({ id: z.string().min(1) });
