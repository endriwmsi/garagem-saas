import { createServerFn } from "@tanstack/react-start";
import { db, schema } from "#/core/db";
import { confirmDocumentUploadSchema } from "../schemas/submission";
import { findSubmissionByToken } from "./find-submission";

// A linha em `service_request_document` só é gravada após a confirmação do
// upload (seção 5.6) — o PUT direto pro S3 não passa pelo servidor, então
// isto é o único jeito de saber que o arquivo realmente chegou lá.
export const confirmDocumentUpload = createServerFn({ method: "POST" })
	.validator(confirmDocumentUploadSchema)
	.handler(async ({ data }) => {
		const { customer } = await findSubmissionByToken(data.token);

		const [document] = await db
			.insert(schema.serviceRequestDocument)
			.values({
				serviceRequestId: customer.serviceRequestId,
				customerId: customer.id,
				url: data.url,
				name: data.name,
				mimeType: data.mimeType,
				size: data.size,
				origin: "end_client",
			})
			.returning();

		return document;
	});
