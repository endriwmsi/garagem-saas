import { createServerFn } from "@tanstack/react-start";
import { and, asc, eq } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const listActivePlans = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.handler(async () => {
		return db
			.select()
			.from(schema.plan)
			.where(
				and(eq(schema.plan.isActive, true), eq(schema.plan.isDefault, false)),
			)
			.orderBy(asc(schema.plan.displayOrder));
	});
