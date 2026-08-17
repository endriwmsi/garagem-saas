import { createServerFn } from "@tanstack/react-start";
import { and, eq, notInArray } from "drizzle-orm";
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
			})
			.where(eq(schema.services.id, data.id))
			.returning();

		if (!service) {
			throw new Error("Serviço não encontrado.");
		}

		// Sincroniza os planos permitidos: chave é o par (serviceId, planId), não
		// precisa de diff por id como os campos abaixo.
		if (data.availableToAllPlans) {
			await db
				.delete(schema.servicePlan)
				.where(eq(schema.servicePlan.serviceId, data.id));
		} else if (data.planIds.length > 0) {
			await db
				.delete(schema.servicePlan)
				.where(
					and(
						eq(schema.servicePlan.serviceId, data.id),
						notInArray(schema.servicePlan.planId, data.planIds),
					),
				);
			await db
				.insert(schema.servicePlan)
				.values(data.planIds.map((planId) => ({ serviceId: data.id, planId })))
				.onConflictDoNothing();
		} else {
			await db
				.delete(schema.servicePlan)
				.where(eq(schema.servicePlan.serviceId, data.id));
		}

		// Sincroniza os campos por diff: remove os que saíram do formulário,
		// atualiza os existentes, insere os novos — tudo com `order` = índice
		// no array recebido.
		const keepIds = data.fields
			.map((field) => field.fieldId)
			.filter((id): id is string => Boolean(id));

		if (keepIds.length > 0) {
			await db
				.delete(schema.formField)
				.where(
					and(
						eq(schema.formField.serviceId, data.id),
						notInArray(schema.formField.id, keepIds),
					),
				);
		} else {
			await db
				.delete(schema.formField)
				.where(eq(schema.formField.serviceId, data.id));
		}

		for (const [index, field] of data.fields.entries()) {
			if (field.fieldId) {
				await db
					.update(schema.formField)
					.set({
						name: field.name,
						label: field.label,
						placeholder: field.placeholder,
						type: field.type,
						required: field.required,
						width: field.width,
						options: field.options,
						order: index,
					})
					.where(
						and(
							eq(schema.formField.id, field.fieldId),
							eq(schema.formField.serviceId, data.id),
						),
					);
			} else {
				await db.insert(schema.formField).values({
					serviceId: data.id,
					name: field.name,
					label: field.label,
					placeholder: field.placeholder,
					type: field.type,
					required: field.required,
					width: field.width,
					options: field.options,
					order: index,
				});
			}
		}

		return service;
	});
