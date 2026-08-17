import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

const pendingPlan = alias(schema.plan, "pending_plan");

export const getMySubscription = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.handler(async ({ context }) => {
		const [row] = await db
			.select({
				subscription: schema.subscription,
				plan: schema.plan,
				pendingPlanName: pendingPlan.name,
			})
			.from(schema.subscription)
			.innerJoin(schema.plan, eq(schema.subscription.planId, schema.plan.id))
			.leftJoin(
				pendingPlan,
				eq(schema.subscription.pendingPlanId, pendingPlan.id),
			)
			.where(eq(schema.subscription.userId, context.user.id))
			.limit(1);

		return row ?? null;
	});
