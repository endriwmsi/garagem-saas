import { z } from "zod";

export const inviteSeatSchema = z.object({
	email: z.email("E-mail inválido."),
	roleId: z.string().min(1, "Selecione uma role."),
});
export type InviteSeatInput = z.infer<typeof inviteSeatSchema>;

export const acceptInvitationSchema = z.object({
	token: z.string().min(1),
	name: z.string().min(2, "Informe seu nome."),
	username: z
		.string()
		.min(3, "O usuário precisa ter pelo menos 3 caracteres.")
		.max(30, "O usuário pode ter no máximo 30 caracteres.")
		.regex(
			/^[a-zA-Z0-9_.]+$/,
			"Use apenas letras, números, ponto e underscore.",
		),
	password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres."),
});
export type AcceptInvitationInput = z.infer<typeof acceptInvitationSchema>;

export const revokeInvitationSchema = z.object({
	invitationId: z.string().min(1),
});

export const banSeatSchema = z.object({
	userId: z.string().min(1),
});
