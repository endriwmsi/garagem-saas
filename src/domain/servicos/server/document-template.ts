import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { createPresignedUploadUrl } from "#/shared/lib/s3";
import {
	documentTemplateUploadUrlSchema,
	removeDocumentTemplateSchema,
	setDocumentTemplateSchema,
} from "../schemas/service";

// Chave fixa — um novo upload sobrescreve o template anterior (mesmo padrão
// de `getSignatureTemplateUploadUrl`).
export const getDocumentTemplateUploadUrl = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("servicos:update")])
	.validator(documentTemplateUploadUrlSchema)
	.handler(async ({ data }) => {
		const key = `services/${data.serviceId}/document-template.pdf`;
		return createPresignedUploadUrl(key, "application/pdf");
	});

export const setDocumentTemplate = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("servicos:update")])
	.validator(setDocumentTemplateSchema)
	.handler(async ({ data }) => {
		const [service] = await db
			.update(schema.services)
			.set({ documentTemplateUrl: data.documentTemplateUrl })
			.where(eq(schema.services.id, data.serviceId))
			.returning();
		return service;
	});

export const removeDocumentTemplate = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("servicos:update")])
	.validator(removeDocumentTemplateSchema)
	.handler(async ({ data }) => {
		const [service] = await db
			.update(schema.services)
			.set({ documentTemplateUrl: null })
			.where(eq(schema.services.id, data.serviceId))
			.returning();
		return service;
	});
