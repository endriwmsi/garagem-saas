import { createServerFn } from "@tanstack/react-start";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { createPresignedUploadUrl } from "#/shared/lib/s3";
import { adBannerUploadUrlSchema } from "../schemas/ad-banner";

const EXTENSION_BY_CONTENT_TYPE: Record<string, string> = {
	"image/png": "png",
	"image/jpeg": "jpg",
	"image/webp": "webp",
};

/**
 * Emite a URL pré-assinada de upload de uma imagem de banner (mesmo padrão
 * de `get-cover-upload-url.ts`): o arquivo vai direto do client para o S3. Na
 * criação o banner ainda não tem `id`, então `bannerId` é opcional — sem ele,
 * usa uma pasta aleatória só pra namespacing da chave.
 */
export const getAdBannerUploadUrl = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("conteudo:manage")])
	.validator(adBannerUploadUrlSchema)
	.handler(async ({ data }) => {
		const extension = EXTENSION_BY_CONTENT_TYPE[data.contentType];
		const folder = data.bannerId ?? crypto.randomUUID();
		const key = `ad-banners/${folder}/${data.kind}-${Date.now()}.${extension}`;
		return createPresignedUploadUrl(key, data.contentType);
	});
