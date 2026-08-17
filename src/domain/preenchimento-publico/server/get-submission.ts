import { createServerFn } from "@tanstack/react-start";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "#/core/db";
import { findSubmissionByToken } from "./find-submission";

/**
 * Sem sessão — o token do `public_submission` é a própria autenticação
 * (seção 5.6). Nunca expõe `userId`/responsável, só o necessário para o
 * cliente final preencher e assinar.
 */
export const getSubmission = createServerFn({ method: "GET" })
	.validator((token: unknown) => (typeof token === "string" ? token : ""))
	.handler(async ({ data: token }) => {
		const { submission, customer, service } =
			await findSubmissionByToken(token);

		const fields = await db
			.select()
			.from(schema.formField)
			.where(eq(schema.formField.serviceId, service.id))
			.orderBy(asc(schema.formField.order));

		const fieldValues = await db
			.select()
			.from(schema.serviceRequestFieldValue)
			.where(eq(schema.serviceRequestFieldValue.customerId, customer.id));

		const documents = await db
			.select()
			.from(schema.serviceRequestDocument)
			.where(eq(schema.serviceRequestDocument.customerId, customer.id));

		return {
			submission,
			service,
			fields,
			fieldValues: Object.fromEntries(
				fieldValues.map((fv) => [fv.formFieldId, fv.value ?? ""]),
			),
			documents,
		};
	});
