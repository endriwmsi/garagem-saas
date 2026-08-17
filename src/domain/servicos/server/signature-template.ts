import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { createPresignedUploadUrl } from "#/shared/lib/s3";
import {
	removeSignatureTemplateSchema,
	setDocumentPositionsSchema,
	setSignatureTemplateSchema,
	signatureTemplateUploadUrlSchema,
} from "../schemas/service";

// Chave fixa (sem timestamp, ao contrário da capa) — um novo upload
// sobrescreve o template anterior, o que é o comportamento certo aqui: a
// posição do campo de assinatura já salva só faz sentido para o PDF que a
// gerou.
export const getSignatureTemplateUploadUrl = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("servicos:update")])
	.validator(signatureTemplateUploadUrlSchema)
	.handler(async ({ data }) => {
		const key = `services/${data.serviceId}/signature-template.pdf`;
		return createPresignedUploadUrl(key, "application/pdf");
	});

// Um novo template zera as posições salvas — a página/coordenadas antigas
// provavelmente não fazem mais sentido no documento novo, o seat precisa
// reposicionar os campos antes de salvar de novo.
export const setSignatureTemplate = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("servicos:update")])
	.validator(setSignatureTemplateSchema)
	.handler(async ({ data }) => {
		const [service] = await db
			.update(schema.services)
			.set({
				signatureTemplateUrl: data.signatureTemplateUrl,
				signatureFieldPosition: null,
				documentFieldPositions: null,
			})
			.where(eq(schema.services.id, data.serviceId))
			.returning();
		return service;
	});

// Salva a posição da assinatura e a lista de form_fields que o seat também
// escolheu incluir no documento — sempre juntos, o editor tem um único botão
// "Salvar posições" para as duas coisas.
export const setDocumentPositions = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("servicos:update")])
	.validator(setDocumentPositionsSchema)
	.handler(async ({ data }) => {
		const [service] = await db
			.update(schema.services)
			.set({
				signatureFieldPosition: data.signaturePosition,
				documentFieldPositions: data.fieldPositions,
			})
			.where(eq(schema.services.id, data.serviceId))
			.returning();
		return service;
	});

export const removeSignatureTemplate = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("servicos:update")])
	.validator(removeSignatureTemplateSchema)
	.handler(async ({ data }) => {
		const [service] = await db
			.update(schema.services)
			.set({
				signatureTemplateUrl: null,
				signatureFieldPosition: null,
				documentFieldPositions: null,
			})
			.where(eq(schema.services.id, data.serviceId))
			.returning();
		return service;
	});
