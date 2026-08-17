import { createServerFn } from "@tanstack/react-start";
import { asc } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const listServices = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("servicos:read")])
	.handler(async () => {
		return db
			.select()
			.from(schema.services)
			.orderBy(asc(schema.services.order));
	});
