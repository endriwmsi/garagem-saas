import { createServerFn } from "@tanstack/react-start";
import { desc, eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const listMovimentacoesByPeca = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("estoque:read")])
	.validator((pecaId: unknown) => (typeof pecaId === "string" ? pecaId : ""))
	.handler(async ({ data: pecaId }) => {
		return db
			.select()
			.from(schema.movimentacaoEstoque)
			.where(eq(schema.movimentacaoEstoque.pecaId, pecaId))
			.orderBy(desc(schema.movimentacaoEstoque.createdAt));
	});
