import { createServerFn } from "@tanstack/react-start";
import { eq, sql } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { getUserPlanId } from "#/domain/assinaturas/server/get-user-plan-id";
import { validateCoupon } from "#/domain/cupons/server/validate-coupon";
import { resolveEffectiveCostPriceInCents } from "#/domain/precos/server/resolve-cost-price";
import { isServiceAllowedForPlan } from "#/domain/servicos/server/service-plan-access";
import { generateToken } from "#/shared/lib/token";
import { createEnvioSchema } from "../schemas/envio";

/**
 * Só members solicitam serviços (seção 1) — não é um `requirePermission` de
 * seat, é uma checagem de `accountType` direta.
 */
export const createEnvio = createServerFn({ method: "POST" })
	.middleware([authMiddleware])
	.validator(createEnvioSchema)
	.handler(async ({ data, context }) => {
		if (context.user.accountType !== "member") {
			throw new Error("Apenas members podem solicitar serviços.");
		}

		const [service] = await db
			.select()
			.from(schema.services)
			.where(eq(schema.services.id, data.serviceId))
			.limit(1);

		if (!service || !service.isActive) {
			throw new Error("Serviço não encontrado ou inativo.");
		}

		const planId = await getUserPlanId(context.user.id);
		const allowedForPlan = await isServiceAllowedForPlan(service, planId);
		if (!allowedForPlan) {
			throw new Error("Este serviço não está disponível no seu plano atual.");
		}

		const fields = await db
			.select()
			.from(schema.formField)
			.where(eq(schema.formField.serviceId, service.id));

		if (fields.length === 0) {
			throw new Error(
				"Este serviço não possui campos configurados para solicitação.",
			);
		}

		const requiredFields = fields.filter((field) => field.required);
		for (const customerInput of data.customers) {
			for (const field of requiredFields) {
				if (!customerInput.fieldValues[field.id]?.trim()) {
					throw new Error(`Preencha o campo obrigatório "${field.label}".`);
				}
			}
		}

		// Best-effort: identidade só existe quando o serviço tem esse tipo de
		// campo — muitos serviços não precisam de nome/documento (seção 5.4).
		const nameField = fields.find((field) => field.type === "text");
		const documentField = fields.find(
			(field) => field.type === "cpf" || field.type === "cnpj",
		);

		const quantity = data.customers.length;
		// Preço pago pelo member (não o basePriceInCents do catálogo) — o
		// custo específico que quem o indicou configurou pra ele nesse
		// serviço (seção 5.7, preço por indicado, não mais um valor uniforme).
		const costPriceInCents = await resolveEffectiveCostPriceInCents(
			context.user.id,
			service.id,
		);
		const subtotalInCents = costPriceInCents * quantity;

		let discountAmountInCents = 0;
		let couponId: string | null = null;

		if (data.couponCode) {
			const result = await validateCoupon(
				data.couponCode,
				context.user.id,
				subtotalInCents,
			);
			discountAmountInCents = result.discountAmountInCents;
			couponId = result.couponId;
		}

		const [request] = await db
			.insert(schema.serviceRequest)
			.values({
				userId: context.user.id,
				serviceId: service.id,
				acaoId: data.acaoId ?? null,
				quantity,
				totalPriceInCents: subtotalInCents - discountAmountInCents,
				paymentMode: data.paymentMode,
				couponCode: data.couponCode,
				discountAmountInCents,
			})
			.returning();

		// Devolvido pro client na mesma ordem de `data.customers` — é como ele
		// sabe a qual `customerId` real vincular o arquivo local (`File`) que
		// ainda não existia no banco no momento em que foi selecionado.
		const insertedCustomers: Array<
			typeof schema.serviceRequestCustomer.$inferSelect
		> = [];

		for (const customerInput of data.customers) {
			const [customer] = await db
				.insert(schema.serviceRequestCustomer)
				.values({
					serviceRequestId: request.id,
					nome: nameField
						? (customerInput.fieldValues[nameField.id] ?? null)
						: null,
					documento: documentField
						? (customerInput.fieldValues[documentField.id] ?? null)
						: null,
				})
				.returning();
			insertedCustomers.push(customer);

			const fieldEntries = Object.entries(customerInput.fieldValues);
			if (fieldEntries.length > 0) {
				await db.insert(schema.serviceRequestFieldValue).values(
					fieldEntries.map(([formFieldId, value]) => ({
						customerId: customer.id,
						formFieldId,
						value,
					})),
				);
			}

			// Cliente ganha o link público já na criação — evita um estado
			// "meio-criado" sem link (seção 5.4/5.6). A tela de preenchimento é
			// a Fase 7.
			if (service.publicLinkEnabled) {
				await db.insert(schema.publicSubmission).values({
					customerId: customer.id,
					token: generateToken(),
				});
			}
		}

		if (couponId) {
			await db
				.update(schema.coupon)
				.set({ usageCount: sql`${schema.coupon.usageCount} + 1` })
				.where(eq(schema.coupon.id, couponId));

			await db.insert(schema.couponUsage).values({
				couponId,
				userId: context.user.id,
				serviceRequestId: request.id,
				discountAmountInCents,
			});
		}

		return { ...request, customers: insertedCustomers };
	});
