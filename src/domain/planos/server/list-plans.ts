import { createServerFn } from "@tanstack/react-start";
import { asc, eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const listPlans = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("planos:read")])
	.handler(async () => {
		return db
			.select()
			.from(schema.plan)
			.where(eq(schema.plan.isDefault, false))
			.orderBy(asc(schema.plan.displayOrder));
	});
