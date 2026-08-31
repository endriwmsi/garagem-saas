import { z } from "zod";

// Só os campos editáveis depois de criada — itens/peças ficam travados
// (mexer neles depois exigiria reconciliar a baixa de estoque já feita, fora
// do escopo desta fase).
export const updateDetalhesSchema = z.object({
	id: z.string().min(1),
	mecanicoResponsavelId: z.string().optional(),
	diagnostico: z.string().optional(),
	descricaoAprovacao: z.string().optional(),
	prazoEstimado: z.string().optional(),
});
export type UpdateDetalhesInput = z.infer<typeof updateDetalhesSchema>;
