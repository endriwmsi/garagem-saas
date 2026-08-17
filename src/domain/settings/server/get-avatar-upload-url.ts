import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "#/core/auth/middleware";
import { createPresignedUploadUrl } from "#/shared/lib/s3";
import { avatarUploadUrlSchema } from "../schemas/settings";

const EXTENSION_BY_CONTENT_TYPE: Record<string, string> = {
	"image/png": "png",
	"image/jpeg": "jpg",
	"image/webp": "webp",
};

// Mesmo padrão de upload direto do serviço (get-cover-upload-url.ts): o
// arquivo vai direto do client pro S3, o Worker só autoriza o PUT.
export const getAvatarUploadUrl = createServerFn({ method: "POST" })
	.middleware([authMiddleware])
	.validator(avatarUploadUrlSchema)
	.handler(async ({ data, context }) => {
		const extension = EXTENSION_BY_CONTENT_TYPE[data.contentType];
		const key = `avatars/${context.user.id}/avatar-${Date.now()}.${extension}`;
		return createPresignedUploadUrl(key, data.contentType);
	});
