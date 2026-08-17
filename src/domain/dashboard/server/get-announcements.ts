import { createServerFn } from "@tanstack/react-start";
import { desc, eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

// Feed público (member + seat) — só avisos ativos, mais recentes primeiro.
export const getActiveAnnouncements = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.handler(async () => {
		return db
			.select()
			.from(schema.announcement)
			.where(eq(schema.announcement.active, true))
			.orderBy(desc(schema.announcement.createdAt))
			.limit(20);
	});

// Listagem completa (inclui inativos) — só para quem gerencia conteúdo.
export const listAnnouncements = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("conteudo:manage")])
	.handler(async () => {
		return db
			.select()
			.from(schema.announcement)
			.orderBy(desc(schema.announcement.createdAt));
	});
