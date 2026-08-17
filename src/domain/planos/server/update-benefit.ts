import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { updateBenefitSchema } from "../schemas/benefit";

export const updateBenefit = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("planos:manage")])
	.validator(updateBenefitSchema)
	.handler(async ({ data }) => {
		const { id, ...values } = data;
		const [benefit] = await db
			.update(schema.planBenefit)
			.set(values)
			.where(eq(schema.planBenefit.id, id))
			.returning();
		return benefit;
	});
