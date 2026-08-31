import { z } from "zod";

export const updateRemuneracaoSchema = z.object({
	userId: z.string().min(1),
	salarioFixoCentavos: z.number().int().min(0).nullable(),
	valorHoraCentavos: z.number().int().min(0).nullable(),
});
export type UpdateRemuneracaoInput = z.infer<typeof updateRemuneracaoSchema>;

export const updatePinSchema = z.object({
	userId: z.string().min(1),
	pin: z.string().regex(/^\d{4,6}$/, "PIN deve ter de 4 a 6 dígitos."),
});
export type UpdatePinInput = z.infer<typeof updatePinSchema>;
