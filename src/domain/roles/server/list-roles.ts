import { createServerFn } from "@tanstack/react-start";
import { asc } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const listRoles = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("seats:read")])
	.handler(async () => {
		return db.select().from(schema.role).orderBy(asc(schema.role.name));
	});
