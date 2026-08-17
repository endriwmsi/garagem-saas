import { createServerFn } from "@tanstack/react-start";
import { asc } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const listBenefits = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("planos:read")])
	.handler(async () => {
		return db
			.select()
			.from(schema.planBenefit)
			.orderBy(asc(schema.planBenefit.displayOrder));
	});
