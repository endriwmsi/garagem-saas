import { z } from "zod";

export const createOwnerSchema = z.object({
	companyName: z.string().min(2, "Informe o nome da empresa."),
	name: z.string().min(2, "Informe seu nome."),
	email: z.email("E-mail inválido."),
	password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres."),
});

export type CreateOwnerInput = z.infer<typeof createOwnerSchema>;
