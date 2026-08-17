import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { auth } from "#/core/auth/config";
import { db, schema } from "#/core/db";
import { createFeedbackSchema } from "../schemas/feedback";

// Público (seção 5.11) — funciona com ou sem sessão. Se houver sessão,
// anexa `userId`; senão grava como feedback anônimo.
export const createFeedback = createServerFn({ method: "POST" })
	.validator(createFeedbackSchema)
	.handler(async ({ data }) => {
		const request = getRequest();
		const session = await auth.api.getSession({ headers: request.headers });

		const [entry] = await db
			.insert(schema.feedback)
			.values({
				userId: session?.user.id ?? null,
				type: data.type,
				content: data.content,
			})
			.returning();

		return entry;
	});
