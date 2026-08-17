import { createServerFn } from "@tanstack/react-start";
import { desc } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const listChangelogs = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("conteudo:manage")])
	.handler(async () => {
		return db
			.select()
			.from(schema.changelog)
			.orderBy(desc(schema.changelog.createdAt));
	});
