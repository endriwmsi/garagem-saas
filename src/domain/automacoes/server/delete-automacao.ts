import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { deleteAutomacaoSchema } from "../schemas/automacao";

export const deleteAutomacao = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("automacoes:manage")])
	.validator(deleteAutomacaoSchema)
	.handler(async ({ data }) => {
		await db.delete(schema.automacao).where(eq(schema.automacao.id, data.id));
		return { success: true as const };
	});
