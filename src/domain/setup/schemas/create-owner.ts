import { z } from "zod";

export const createOwnerSchema = z.object({
	companyName: z.string().min(2, "Informe o nome da empresa."),
	name: z.string().min(2, "Informe seu nome."),
	username: z
		.string()
		.min(3, "O usuário precisa ter pelo menos 3 caracteres.")
		.max(30, "O usuário pode ter no máximo 30 caracteres.")
		.regex(
			/^[a-zA-Z0-9_.]+$/,
			"Use apenas letras, números, ponto e underscore.",
		),
	email: z.email("E-mail inválido."),
	password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres."),
});

export type CreateOwnerInput = z.infer<typeof createOwnerSchema>;
