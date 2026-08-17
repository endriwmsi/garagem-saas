import { createServerFn } from "@tanstack/react-start";
import { and, eq } from "drizzle-orm";
import { db, schema } from "#/core/db";
import { submitFieldsSchema } from "../schemas/submission";
import { findSubmissionByToken } from "./find-submission";

/**
 * Grava as respostas do cliente final direto em `service_request_customer`/
 * `service_request_field_value` (seção 5.6 — o `public_submission` não
 * duplica esses dados, só guarda o mecanismo do link). Se o serviço não
 * exigir assinatura nem documento, este é o último passo — status já fecha
 * em "preenchido".
 */
export const submitFields = createServerFn({ method: "POST" })
	.validator(submitFieldsSchema)
	.handler(async ({ data }) => {
		const { submission, customer, service } = await findSubmissionByToken(
			data.token,
		);

		if (submission.status !== "aguardando_preenchimento") {
			throw new Error("Este link já foi preenchido.");
		}

		for (const [formFieldId, value] of Object.entries(data.fieldValues)) {
			const [existing] = await db
				.select({ id: schema.serviceRequestFieldValue.id })
				.from(schema.serviceRequestFieldValue)
				.where(
					and(
						eq(schema.serviceRequestFieldValue.customerId, customer.id),
						eq(schema.serviceRequestFieldValue.formFieldId, formFieldId),
					),
				)
				.limit(1);

			if (existing) {
				await db
					.update(schema.serviceRequestFieldValue)
					.set({ value })
					.where(eq(schema.serviceRequestFieldValue.id, existing.id));
			} else {
				await db.insert(schema.serviceRequestFieldValue).values({
					customerId: customer.id,
					formFieldId,
					value,
				});
			}
		}

		// "preenchido" fecha aqui só quando não há assinatura pendente —
		// documento (se exigido) é um passo separado e opcional depois de
		// "preenchido" (ver complete-submission.ts), não bloqueia este status.
		const isDone = !service.requiresSignature;

		if (isDone) {
			await db
				.update(schema.publicSubmission)
				.set({ status: "preenchido" })
				.where(eq(schema.publicSubmission.id, submission.id));
		}

		return { success: true as const, done: isDone };
	});
