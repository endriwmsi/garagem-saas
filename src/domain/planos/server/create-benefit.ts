import { createServerFn } from "@tanstack/react-start";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { benefitSchema } from "../schemas/benefit";

export const createBenefit = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("planos:manage")])
	.validator(benefitSchema)
	.handler(async ({ data }) => {
		const [benefit] = await db
			.insert(schema.planBenefit)
			.values(data)
			.returning();
		return benefit;
	});
