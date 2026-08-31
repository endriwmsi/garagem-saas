import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { slugify } from "#/shared/lib/slug";
import { updateServiceSchema } from "../schemas/service";
import { ensureUniqueSlug } from "./ensure-unique-slug";

export const updateService = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("servicos:update")])
	.validator(updateServiceSchema)
	.handler(async ({ data }) => {
		const baseSlug = slugify(data.slug || data.title);
		const slug = await ensureUniqueSlug(baseSlug, data.id);

		const [service] = await db
			.update(schema.services)
			.set({
				title: data.title,
				slug,
				description: data.description,
				category: data.category,
				basePriceInCents: data.basePriceInCents,
				estimatedMinutes: data.estimatedMinutes,
				isRecorrente: data.isRecorrente,
				intervaloDiasRecomendado: data.intervaloDiasRecomendado,
			})
			.where(eq(schema.services.id, data.id))
			.returning();

		if (!service) {
			throw new Error("Serviço não encontrado.");
		}

		return service;
	});
