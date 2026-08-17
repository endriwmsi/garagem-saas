import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { db, schema } from "#/core/db";
import { completeSubmissionSchema } from "../schemas/submission";
import { findSubmissionByToken } from "./find-submission";

export const completeSubmission = createServerFn({ method: "POST" })
	.validator(completeSubmissionSchema)
	.handler(async ({ data }) => {
		const { submission } = await findSubmissionByToken(data.token);

		if (submission.status !== "preenchido") {
			throw new Error("Conclua o preenchimento e a assinatura antes.");
		}

		await db
			.update(schema.publicSubmission)
			.set({ status: "documentos_enviados" })
			.where(eq(schema.publicSubmission.id, submission.id));

		return { success: true as const };
	});
