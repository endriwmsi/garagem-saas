import { createServerFn } from "@tanstack/react-start";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { planSchema } from "../schemas/plan";

export const createPlan = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("planos:manage")])
	.validator(planSchema)
	.handler(async ({ data }) => {
		const [plan] = await db.insert(schema.plan).values(data).returning();
		return plan;
	});
