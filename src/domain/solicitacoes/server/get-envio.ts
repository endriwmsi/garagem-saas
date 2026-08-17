import { createServerFn } from "@tanstack/react-start";
import { asc, eq, inArray } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const getEnvio = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.validator((id: unknown) => (typeof id === "string" ? id : ""))
	.handler(async ({ data: id, context }) => {
		const [request] = await db
			.select({
				id: schema.serviceRequest.id,
				userId: schema.serviceRequest.userId,
				serviceId: schema.serviceRequest.serviceId,
				serviceTitle: schema.services.title,
				quantity: schema.serviceRequest.quantity,
				totalPriceInCents: schema.serviceRequest.totalPriceInCents,
				status: schema.serviceRequest.status,
				paid: schema.serviceRequest.paid,
				paidAt: schema.serviceRequest.paidAt,
				paymentStatus: schema.serviceRequest.paymentStatus,
				paymentMode: schema.serviceRequest.paymentMode,
				createdAt: schema.serviceRequest.createdAt,
				requesterName: schema.user.name,
				requesterEmail: schema.user.email,
				requesterPhone: schema.user.phone,
			})
			.from(schema.serviceRequest)
			.innerJoin(
				schema.services,
				eq(schema.serviceRequest.serviceId, schema.services.id),
			)
			.innerJoin(schema.user, eq(schema.serviceRequest.userId, schema.user.id))
			.where(eq(schema.serviceRequest.id, id))
			.limit(1);

		if (!request) {
			throw new Error("Envio não encontrado.");
		}

		if (
			context.user.accountType === "member" &&
			request.userId !== context.user.id
		) {
			throw new Error("FORBIDDEN");
		}

		const customerRows = await db
			.select({
				id: schema.serviceRequestCustomer.id,
				serviceRequestId: schema.serviceRequestCustomer.serviceRequestId,
				nome: schema.serviceRequestCustomer.nome,
				documento: schema.serviceRequestCustomer.documento,
				status: schema.serviceRequestCustomer.status,
				observacao: schema.serviceRequestCustomer.observacao,
				createdAt: schema.serviceRequestCustomer.createdAt,
				publicSubmissionToken: schema.publicSubmission.token,
				submissionStatus: schema.publicSubmission.status,
				signatureUrl: schema.publicSubmission.signatureUrl,
				signedDocumentUrl: schema.publicSubmission.signedDocumentUrl,
				signedAt: schema.publicSubmission.signedAt,
			})
			.from(schema.serviceRequestCustomer)
			.leftJoin(
				schema.publicSubmission,
				eq(
					schema.publicSubmission.customerId,
					schema.serviceRequestCustomer.id,
				),
			)
			.where(eq(schema.serviceRequestCustomer.serviceRequestId, id))
			.orderBy(asc(schema.serviceRequestCustomer.createdAt));

		const customerIds = customerRows.map((customer) => customer.id);

		const documentRows =
			customerIds.length > 0
				? await db
						.select({
							id: schema.serviceRequestDocument.id,
							customerId: schema.serviceRequestDocument.customerId,
							url: schema.serviceRequestDocument.url,
							name: schema.serviceRequestDocument.name,
							origin: schema.serviceRequestDocument.origin,
							createdAt: schema.serviceRequestDocument.createdAt,
						})
						.from(schema.serviceRequestDocument)
						.where(
							inArray(schema.serviceRequestDocument.customerId, customerIds),
						)
						.orderBy(asc(schema.serviceRequestDocument.createdAt))
				: [];

		const documentsByCustomer = new Map<string, typeof documentRows>();
		for (const row of documentRows) {
			if (!row.customerId) continue;
			const existing = documentsByCustomer.get(row.customerId) ?? [];
			existing.push(row);
			documentsByCustomer.set(row.customerId, existing);
		}

		const fieldValueRows =
			customerIds.length > 0
				? await db
						.select({
							customerId: schema.serviceRequestFieldValue.customerId,
							label: schema.formField.label,
							value: schema.serviceRequestFieldValue.value,
							order: schema.formField.order,
						})
						.from(schema.serviceRequestFieldValue)
						.innerJoin(
							schema.formField,
							eq(
								schema.serviceRequestFieldValue.formFieldId,
								schema.formField.id,
							),
						)
						.where(
							inArray(schema.serviceRequestFieldValue.customerId, customerIds),
						)
						.orderBy(asc(schema.formField.order))
				: [];

		const fieldValuesByCustomer = new Map<
			string,
			{ label: string; value: string | null }[]
		>();
		for (const row of fieldValueRows) {
			const existing = fieldValuesByCustomer.get(row.customerId) ?? [];
			existing.push({ label: row.label, value: row.value });
			fieldValuesByCustomer.set(row.customerId, existing);
		}

		const customers = customerRows.map((customer) => ({
			...customer,
			fieldValues: fieldValuesByCustomer.get(customer.id) ?? [],
			documents: documentsByCustomer.get(customer.id) ?? [],
		}));

		return { request, customers };
	});
