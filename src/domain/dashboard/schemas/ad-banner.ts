import { z } from "zod";

export const AD_BANNER_MAX_SIZE_BYTES = 4 * 1024 * 1024;
export const AD_BANNER_ALLOWED_TYPES = [
	"image/png",
	"image/jpeg",
	"image/webp",
] as const;

// Validação client-side reaproveitando o mesmo limite/tipos que o servidor
// aceita ao emitir a URL pré-assinada (get-ad-banner-upload-url.ts).
export const adBannerFileSchema = z
	.instanceof(File)
	.refine(
		(file) => file.size <= AD_BANNER_MAX_SIZE_BYTES,
		"Imagem muito grande (máx. 4MB).",
	)
	.refine(
		(file) =>
			AD_BANNER_ALLOWED_TYPES.includes(
				file.type as (typeof AD_BANNER_ALLOWED_TYPES)[number],
			),
		"Formato não suportado — use PNG, JPEG ou WebP.",
	);

export const adBannerUploadUrlSchema = z.object({
	bannerId: z.string().min(1).optional(),
	kind: z.enum(["desktop", "mobile"]),
	contentType: z.enum(AD_BANNER_ALLOWED_TYPES),
});

// Campos de texto do form — os campos de imagem são tratados à parte (upload
// direto pro S3 antes do submit), por isso não entram neste schema.
export const adBannerFormSchema = z.object({
	alt: z.string().min(2, "Informe um texto alternativo."),
	href: z.string().url("URL inválida.").optional().or(z.literal("")),
	active: z.boolean(),
	order: z.number().int(),
});
export type AdBannerFormInput = z.infer<typeof adBannerFormSchema>;

export const createAdBannerSchema = adBannerFormSchema.extend({
	desktopImageUrl: z.string().url(),
	mobileImageUrl: z.string().url(),
});
export type CreateAdBannerInput = z.infer<typeof createAdBannerSchema>;

export const updateAdBannerSchema = createAdBannerSchema.extend({
	id: z.string().min(1),
});
export type UpdateAdBannerInput = z.infer<typeof updateAdBannerSchema>;

export const deleteAdBannerSchema = z.object({ id: z.string().min(1) });
