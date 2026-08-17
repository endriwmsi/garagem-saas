import { z } from "zod";

export const configuracoesSearchSchema = z.object({
	tab: z
		.enum(["perfil", "assinatura", "seguranca", "instalacao"])
		.optional()
		.default("perfil"),
});
export type ConfiguracoesSearch = z.infer<typeof configuracoesSearchSchema>;
