import { createServerFn } from "@tanstack/react-start";
import { createPresignedUploadUrl } from "#/shared/lib/s3";
import { signatureUploadUrlSchema } from "../schemas/submission";
import { findSubmissionByToken } from "./find-submission";

export const getSignatureUploadUrl = createServerFn({ method: "POST" })
	.validator(signatureUploadUrlSchema)
	.handler(async ({ data }) => {
		const { submission, service } = await findSubmissionByToken(data.token);

		if (!service.requiresSignature) {
			throw new Error("Este serviço não exige assinatura.");
		}
		if (submission.status !== "aguardando_preenchimento") {
			throw new Error("Este link já foi assinado.");
		}

		const key = `submissions/${submission.id}/assinatura.png`;
		return createPresignedUploadUrl(key, data.contentType);
	});
