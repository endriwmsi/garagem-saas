import { createServerFn } from "@tanstack/react-start";
import { desc } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { requireCreationAllowed } from "#/core/license/cycle";
import { slugify } from "#/shared/lib/slug";
import { createServiceSchema } from "../schemas/service";
import { ensureUniqueSlug } from "./ensure-unique-slug";

export const createService = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("servicos:create")])
	.validator(createServiceSchema)
	.handler(async ({ data }) => {
		await requireCreationAllowed();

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
				warningMessage: data.warningMessage || null,
				basePriceInCents: data.basePriceInCents,
				category: data.category,
				icon: data.icon ?? null,
				associacaoId: data.associacaoId ?? null,
				requiresDocument: data.requiresDocument,
				allowsSuccessPayment: data.allowsSuccessPayment,
				publicLinkEnabled: data.publicLinkEnabled,
				requiresSignature: data.requiresSignature,
				requiresAcao: data.requiresAcao,
				allowsPlanilhaUpload: data.allowsPlanilhaUpload,
				availableToAllPlans: data.availableToAllPlans,
				order: (last?.order ?? -1) + 1,
			})
			.returning();

		if (!data.availableToAllPlans && data.planIds.length > 0) {
			await db.insert(schema.servicePlan).values(
				data.planIds.map((planId) => ({
					serviceId: service.id,
					planId,
				})),
			);
		}

		if (data.fields.length > 0) {
			await db.insert(schema.formField).values(
				data.fields.map((field, index) => ({
					serviceId: service.id,
					name: field.name,
					label: field.label,
					placeholder: field.placeholder,
					type: field.type,
					required: field.required,
					width: field.width,
					options: field.options,
					order: index,
				})),
			);
		}

		return service;
	});
