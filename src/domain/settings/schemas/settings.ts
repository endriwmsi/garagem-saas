import { z } from "zod";

// Um único campo por chamada (EditableRow salva campo a campo) — todos
// opcionais aqui, o server só aplica o que veio preenchido.
export const updateProfileSchema = z.object({
	name: z.string().min(2, "Informe seu nome.").optional(),
	email: z.email("E-mail inválido.").optional(),
	phone: z.string().optional(),
	cpf: z.string().optional(),
	cnpj: z.string().optional(),
	street: z.string().optional(),
	number: z.string().optional(),
	complement: z.string().optional(),
	neighborhood: z.string().optional(),
	city: z.string().optional(),
	uf: z.string().optional(),
	cep: z.string().optional(),
});
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const updatePasswordSchema = z
	.object({
		currentPassword: z.string().min(1, "Informe sua senha atual."),
		newPassword: z
			.string()
			.min(8, "A senha precisa ter pelo menos 8 caracteres."),
		confirmPassword: z.string().min(1, "Confirme a nova senha."),
	})
	.refine((data) => data.newPassword === data.confirmPassword, {
		message: "As senhas não coincidem.",
		path: ["confirmPassword"],
	});
export type UpdatePasswordInput = z.infer<typeof updatePasswordSchema>;

export const AVATAR_MAX_SIZE_BYTES = 4 * 1024 * 1024;
export const AVATAR_ALLOWED_TYPES = [
	"image/png",
	"image/jpeg",
	"image/webp",
] as const;

// Validação client-side reaproveitando o mesmo limite/tipos que o servidor
// aceita ao emitir a URL pré-assinada (get-avatar-upload-url.ts) — feedback
// imediato antes de gastar uma chamada de rede.
export const avatarFileSchema = z
	.instanceof(File)
	.refine(
		(file) => file.size <= AVATAR_MAX_SIZE_BYTES,
		"Imagem muito grande (máx. 4MB).",
	)
	.refine(
		(file) =>
			AVATAR_ALLOWED_TYPES.includes(
				file.type as (typeof AVATAR_ALLOWED_TYPES)[number],
			),
		"Formato não suportado — use PNG, JPEG ou WebP.",
	);

export const avatarUploadUrlSchema = z.object({
	contentType: z.enum(AVATAR_ALLOWED_TYPES),
});
export const setAvatarSchema = z.object({ imageUrl: z.string().url() });
