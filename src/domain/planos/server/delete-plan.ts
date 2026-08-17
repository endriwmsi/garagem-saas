import { createServerFn } from "@tanstack/react-start";
import { count, eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { deletePlanSchema } from "../schemas/plan";

export const deletePlan = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("planos:manage")])
	.validator(deletePlanSchema)
	.handler(async ({ data }) => {
		const [{ value: subscribers }] = await db
			.select({ value: count() })
			.from(schema.subscription)
			.where(eq(schema.subscription.planId, data.id));

		if (subscribers > 0) {
			throw new Error(
				"Este plano tem assinantes e não pode ser excluído. Desative-o em vez disso.",
			);
		}

		await db.delete(schema.plan).where(eq(schema.plan.id, data.id));
		return { success: true as const };
	});
