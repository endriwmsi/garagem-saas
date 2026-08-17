import { eq } from "drizzle-orm";
import { db, schema } from "#/core/db";

/**
 * Resolve `public_submission` + `service_request_customer` + `service` a
 * partir do token — usado por todo endpoint público desta feature para não
 * repetir o mesmo join em cada arquivo.
 */
export async function findSubmissionByToken(token: string) {
	const [submission] = await db
		.select()
		.from(schema.publicSubmission)
		.where(eq(schema.publicSubmission.token, token))
		.limit(1);

	if (!submission) {
		throw new Error("Link inválido ou expirado.");
	}

	const [customer] = await db
		.select()
		.from(schema.serviceRequestCustomer)
		.where(eq(schema.serviceRequestCustomer.id, submission.customerId))
		.limit(1);

	if (!customer) {
		throw new Error("Cliente não encontrado.");
	}

	const [request] = await db
		.select({ serviceId: schema.serviceRequest.serviceId })
		.from(schema.serviceRequest)
		.where(eq(schema.serviceRequest.id, customer.serviceRequestId))
		.limit(1);

	if (!request) {
		throw new Error("Envio não encontrado.");
	}

	const [service] = await db
		.select({
			id: schema.services.id,
			title: schema.services.title,
			requiresSignature: schema.services.requiresSignature,
			requiresDocument: schema.services.requiresDocument,
			signatureTemplateUrl: schema.services.signatureTemplateUrl,
			signatureFieldPosition: schema.services.signatureFieldPosition,
			documentFieldPositions: schema.services.documentFieldPositions,
		})
		.from(schema.services)
		.where(eq(schema.services.id, request.serviceId))
		.limit(1);

	if (!service) {
		throw new Error("Serviço não encontrado.");
	}

	return { submission, customer, service };
}
