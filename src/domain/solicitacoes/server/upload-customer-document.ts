import { createServerFn } from "@tanstack/react-start";
import { and, eq } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { createPresignedUploadUrl } from "#/shared/lib/s3";
import {
	confirmCustomerDocumentUploadSchema,
	customerDocumentUploadUrlSchema,
} from "../schemas/envio";

// Confirma que o `service_request_customer` pertence a um envio do próprio
// member — evita que ele suba/confirme documento em cliente de outro member
// só adivinhando os ids.
async function assertOwnsCustomer(
	userId: string,
	serviceRequestId: string,
	customerId: string,
) {
	const [row] = await db
		.select({ id: schema.serviceRequestCustomer.id })
		.from(schema.serviceRequestCustomer)
		.innerJoin(
			schema.serviceRequest,
			eq(
				schema.serviceRequest.id,
				schema.serviceRequestCustomer.serviceRequestId,
			),
		)
		.where(
			and(
				eq(schema.serviceRequestCustomer.id, customerId),
				eq(schema.serviceRequestCustomer.serviceRequestId, serviceRequestId),
				eq(schema.serviceRequest.userId, userId),
			),
		)
		.limit(1);

	if (!row) {
		throw new Error("Cliente não encontrado neste envio.");
	}
}

export const getCustomerDocumentUploadUrl = createServerFn({ method: "POST" })
	.middleware([authMiddleware])
	.validator(customerDocumentUploadUrlSchema)
	.handler(async ({ data, context }) => {
		await assertOwnsCustomer(
			context.user.id,
			data.serviceRequestId,
			data.customerId,
		);
		// uuid em vez de Date.now(): upload múltiplo por cliente dispara vários
		// PUT juntos (Promise.allSettled), risco real de colisão no mesmo ms.
		const key = `envios/${data.serviceRequestId}/${data.customerId}/${crypto.randomUUID()}-${data.fileName}`;
		return createPresignedUploadUrl(key, data.contentType);
	});

// Origem "partner" (seção 5.6) — documento anexado pelo próprio member na
// hora da solicitação, diferente do upload do cliente final via link
// público (`origin: "end_client"`, ver confirm-document-upload.ts).
export const confirmCustomerDocumentUpload = createServerFn({
	method: "POST",
})
	.middleware([authMiddleware])
	.validator(confirmCustomerDocumentUploadSchema)
	.handler(async ({ data, context }) => {
		await assertOwnsCustomer(
			context.user.id,
			data.serviceRequestId,
			data.customerId,
		);

		const [document] = await db
			.insert(schema.serviceRequestDocument)
			.values({
				serviceRequestId: data.serviceRequestId,
				customerId: data.customerId,
				url: data.url,
				name: data.name,
				mimeType: data.mimeType,
				size: data.size,
				uploadedById: context.user.id,
				origin: "partner",
			})
			.returning();

		return document;
	});
