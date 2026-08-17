import { createServerFn } from "@tanstack/react-start";
import { and, asc, eq, inArray } from "drizzle-orm";
import { requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { getFichasForExtractionSchema } from "../schemas/ficha";

/**
 * Monta os dados para a extração (seção "clientes" do seat): a planilha é
 * sempre montada no client (mesmo padrão de `planilha-upload.ts`, SheetJS
 * roda no browser), aqui só devolvemos os dados brutos + as URLs públicas
 * dos arquivos (S3 já serve tudo com URL pública, nunca passa pelo Worker).
 * `customerIds` é filtrado contra `serviceId` — um id de outro serviço
 * enviado por engano/malícia é silenciosamente ignorado, não gera erro.
 */
export const getFichasForExtraction = createServerFn({ method: "POST" })
	.middleware([requirePermission("fichas:process")])
	.validator(getFichasForExtractionSchema)
	.handler(async ({ data }) => {
		const [service] = await db
			.select({
				id: schema.services.id,
				title: schema.services.title,
				requiresDocument: schema.services.requiresDocument,
				requiresSignature: schema.services.requiresSignature,
			})
			.from(schema.services)
			.where(eq(schema.services.id, data.serviceId))
			.limit(1);

		if (!service) {
			throw new Error("Serviço não encontrado.");
		}

		const customerRows = await db
			.select({
				id: schema.serviceRequestCustomer.id,
				nome: schema.serviceRequestCustomer.nome,
				documento: schema.serviceRequestCustomer.documento,
				status: schema.serviceRequestCustomer.status,
				observacao: schema.serviceRequestCustomer.observacao,
				createdAt: schema.serviceRequestCustomer.createdAt,
				partnerName: schema.user.name,
				paid: schema.serviceRequest.paid,
				paymentStatus: schema.serviceRequest.paymentStatus,
				paymentMode: schema.serviceRequest.paymentMode,
				// Preço unitário pago pelo parceiro por este cliente — o request
				// pode cobrir N clientes com desconto de cupom aplicado no total,
				// então dividimos o total pela quantidade em vez de guardar um
				// valor por cliente à parte.
				requestTotalPriceInCents: schema.serviceRequest.totalPriceInCents,
				requestQuantity: schema.serviceRequest.quantity,
			})
			.from(schema.serviceRequestCustomer)
			.innerJoin(
				schema.serviceRequest,
				eq(
					schema.serviceRequestCustomer.serviceRequestId,
					schema.serviceRequest.id,
				),
			)
			.innerJoin(schema.user, eq(schema.serviceRequest.userId, schema.user.id))
			.where(
				and(
					inArray(schema.serviceRequestCustomer.id, data.customerIds),
					eq(schema.serviceRequest.serviceId, data.serviceId),
				),
			);

		const customerIds = customerRows.map((c) => c.id);

		if (customerIds.length === 0) {
			throw new Error("Nenhum cliente válido para extrair.");
		}

		const fields = await db
			.select({
				id: schema.formField.id,
				label: schema.formField.label,
			})
			.from(schema.formField)
			.where(eq(schema.formField.serviceId, data.serviceId))
			.orderBy(asc(schema.formField.order));

		const fieldValueRows = await db
			.select({
				customerId: schema.serviceRequestFieldValue.customerId,
				formFieldId: schema.serviceRequestFieldValue.formFieldId,
				value: schema.serviceRequestFieldValue.value,
			})
			.from(schema.serviceRequestFieldValue)
			.where(inArray(schema.serviceRequestFieldValue.customerId, customerIds));

		const documentRows = service.requiresDocument
			? await db
					.select({
						customerId: schema.serviceRequestDocument.customerId,
						url: schema.serviceRequestDocument.url,
						name: schema.serviceRequestDocument.name,
					})
					.from(schema.serviceRequestDocument)
					.where(inArray(schema.serviceRequestDocument.customerId, customerIds))
			: [];

		const submissionRows = service.requiresSignature
			? await db
					.select({
						customerId: schema.publicSubmission.customerId,
						signedDocumentUrl: schema.publicSubmission.signedDocumentUrl,
					})
					.from(schema.publicSubmission)
					.where(inArray(schema.publicSubmission.customerId, customerIds))
			: [];

		const fieldValuesByCustomer = new Map<
			string,
			{ label: string; value: string | null }[]
		>();
		for (const row of fieldValueRows) {
			const label = fields.find((f) => f.id === row.formFieldId)?.label;
			if (!label) continue;
			const existing = fieldValuesByCustomer.get(row.customerId) ?? [];
			existing.push({ label, value: row.value });
			fieldValuesByCustomer.set(row.customerId, existing);
		}

		const documentsByCustomer = new Map<
			string,
			{ url: string; name: string }[]
		>();
		for (const row of documentRows) {
			if (!row.customerId) continue;
			const existing = documentsByCustomer.get(row.customerId) ?? [];
			existing.push({ url: row.url, name: row.name });
			documentsByCustomer.set(row.customerId, existing);
		}

		const signedDocumentByCustomer = new Map(
			submissionRows
				.filter((row) => row.signedDocumentUrl)
				.map((row) => [row.customerId, row.signedDocumentUrl as string]),
		);

		return {
			service,
			customers: customerRows.map((customer) => {
				const { requestTotalPriceInCents, requestQuantity, ...rest } = customer;
				return {
					...rest,
					unitPriceInCents:
						requestQuantity > 0
							? Math.round(requestTotalPriceInCents / requestQuantity)
							: 0,
					fieldValues: fieldValuesByCustomer.get(customer.id) ?? [],
					documents: documentsByCustomer.get(customer.id) ?? [],
					signedDocumentUrl: signedDocumentByCustomer.get(customer.id) ?? null,
				};
			}),
		};
	});
