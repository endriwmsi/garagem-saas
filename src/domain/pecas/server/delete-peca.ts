import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { deletePecaSchema } from "../schemas/peca";

export const deletePeca = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("pecas:delete")])
	.validator(deletePecaSchema)
	.handler(async ({ data }) => {
		await db.delete(schema.peca).where(eq(schema.peca.id, data.id));
		return { success: true as const };
	});
