import { createServerFn } from "@tanstack/react-start";
import { createPresignedUploadUrl } from "#/shared/lib/s3";
import { documentUploadUrlSchema } from "../schemas/submission";
import { findSubmissionByToken } from "./find-submission";

export const getDocumentUploadUrl = createServerFn({ method: "POST" })
	.validator(documentUploadUrlSchema)
	.handler(async ({ data }) => {
		const { submission, customer } = await findSubmissionByToken(data.token);

		if (submission.status === "aguardando_preenchimento") {
			throw new Error("Preencha e assine antes de enviar documentos.");
		}

		const key = `envios/${customer.serviceRequestId}/${customer.id}/${Date.now()}-${data.fileName}`;
		return createPresignedUploadUrl(key, data.contentType);
	});
