import { createServerFn } from "@tanstack/react-start";
import { asc } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const listAulas = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("aulas:read")])
	.handler(async () => {
		return db
			.select()
			.from(schema.videoAula)
			.orderBy(asc(schema.videoAula.order));
	});
