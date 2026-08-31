import { createServerFn } from "@tanstack/react-start";
import { desc } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { slugify } from "#/shared/lib/slug";
import { createServiceSchema } from "../schemas/service";
import { ensureUniqueSlug } from "./ensure-unique-slug";

export const createService = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("servicos:create")])
	.validator(createServiceSchema)
	.handler(async ({ data }) => {
		const [last] = await db
			.select({ order: schema.services.order })
			.from(schema.services)
			.orderBy(desc(schema.services.order))
			.limit(1);

		// Se o admin não digitou um slug, gera a partir do título — nunca
		// confia cegamente no que veio pronto do client, sempre passa por
		// `slugify` de novo aqui.
		const baseSlug = slugify(data.slug || data.title);
		const slug = await ensureUniqueSlug(baseSlug);

		const [service] = await db
			.insert(schema.services)
			.values({
				title: data.title,
				slug,
				description: data.description,
				category: data.category,
				basePriceInCents: data.basePriceInCents,
				estimatedMinutes: data.estimatedMinutes,
				isRecorrente: data.isRecorrente,
				intervaloDiasRecomendado: data.intervaloDiasRecomendado,
				order: (last?.order ?? -1) + 1,
			})
			.returning();

		return service;
	});
