import z from "zod";

// Aceita e-mail ou username no mesmo campo — `/login` decide qual endpoint
// do Better Auth chamar (`signIn.email` vs `signIn.username`) a partir do
// formato do que foi digitado (ver `isEmailLike` em `login/index.tsx`).
export const loginSchema = z.object({
	identifier: z.string().min(1, "Informe seu e-mail ou usuário."),
	password: z.string().min(1, "Informe sua senha."),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({
	email: z.email("E-mail inválido."),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
	.object({
		newPassword: z
			.string()
			.min(8, "A senha precisa ter pelo menos 8 caracteres."),
		confirmPassword: z.string().min(1, "Confirme sua senha."),
	})
	.refine((data) => data.newPassword === data.confirmPassword, {
		message: "As senhas não coincidem.",
		path: ["confirmPassword"],
	});

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const verifyEmailSchema = z.object({
	otp: z.string().length(6, "O código precisa ter 6 dígitos."),
});

export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;

export const verifyEmailSearchSchema = z.object({
	name: z.string().catch(""),
	email: z.string().catch(""),
});

export type VerifyEmailSearch = z.infer<typeof verifyEmailSearchSchema>;
