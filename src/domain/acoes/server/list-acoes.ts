import { createServerFn } from "@tanstack/react-start";
import { desc } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const listAcoes = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("acoes:read")])
	.handler(async () => {
		return db.select().from(schema.acao).orderBy(desc(schema.acao.createdAt));
	});
