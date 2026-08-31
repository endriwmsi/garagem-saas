import { z } from "zod";

export const updateValorHoraSchema = z.object({
	valorHoraCentavos: z.number().int().min(0),
});
export type UpdateValorHoraInput = z.infer<typeof updateValorHoraSchema>;

export const configuracoesSearchSchema = z.object({
	tab: z
		.enum(["perfil", "seguranca", "instalacao"])
		.optional()
		.default("perfil"),
});
export type ConfiguracoesSearch = z.infer<typeof configuracoesSearchSchema>;
