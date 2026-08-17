import z from "zod";

export const registerSchema = z
	.object({
		name: z.string().min(2, "Informe seu nome."),
		email: z.email("E-mail inválido."),
		password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres."),
		confirmPassword: z.string().min(1, "Confirme sua senha."),
		phone: z.string().min(1, "Informe seu telefone."),
		cpf: z.string().length(11, "CPF deve ter 11 dígitos."),
		cnpj: z.string().length(14, "CNPJ deve ter 14 dígitos."),
		street: z.string().min(1, "Informe o logradouro."),
		number: z.string().min(1, "Informe o número."),
		complement: z.string().optional(),
		neighborhood: z.string().min(1, "Informe o bairro."),
		city: z.string().min(1, "Informe a cidade."),
		cep: z.string().length(8, "CEP deve ter 8 dígitos."),
		referredBy: z.string().optional(),
	})
	.refine((data) => data.password === data.confirmPassword, {
		message: "As senhas não coincidem.",
		path: ["confirmPassword"],
	});

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
	email: z.email("E-mail inválido."),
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
