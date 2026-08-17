import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { updatePlanSchema } from "../schemas/plan";

export const updatePlan = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("planos:manage")])
	.validator(updatePlanSchema)
	.handler(async ({ data }) => {
		const { id, ...values } = data;
		const [plan] = await db
			.update(schema.plan)
			.set(values)
			.where(eq(schema.plan.id, id))
			.returning();
		return plan;
	});
