import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { createPresignedUploadUrl } from "#/shared/lib/s3";
import { coverUploadUrlSchema } from "../schemas/service";

const EXTENSION_BY_CONTENT_TYPE: Record<string, string> = {
	"image/png": "png",
	"image/jpeg": "jpg",
	"image/webp": "webp",
};

/**
 * Emite a URL pré-assinada de upload da capa do serviço (seção 5.6): o
 * arquivo vai direto do client para o S3, o Worker só autoriza o PUT.
 */
export const getCoverUploadUrl = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("servicos:update")])
	.validator(coverUploadUrlSchema)
	.handler(async ({ data }) => {
		const extension = EXTENSION_BY_CONTENT_TYPE[data.contentType];
		const key = `services/${data.serviceId}/cover-${Date.now()}.${extension}`;
		return createPresignedUploadUrl(key, data.contentType);
	});

export const setServiceCoverImage = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("servicos:update")])
	.validator(
		z.object({ serviceId: z.string().min(1), coverImageUrl: z.string().url() }),
	)
	.handler(async ({ data }) => {
		const [service] = await db
			.update(schema.services)
			.set({ coverImageUrl: data.coverImageUrl })
			.where(eq(schema.services.id, data.serviceId))
			.returning();
		return service;
	});
