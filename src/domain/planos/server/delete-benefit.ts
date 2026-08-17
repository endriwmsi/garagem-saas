import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { deleteBenefitSchema } from "../schemas/benefit";

// `plan.benefitIds` é jsonb solto (sem FK) — apagar o benefício exige limpar
// a referência de todo plano que ainda o lista, senão sobra um id órfão.
export const deleteBenefit = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("planos:manage")])
	.validator(deleteBenefitSchema)
	.handler(async ({ data }) => {
		const plans = await db
			.select({ id: schema.plan.id, benefitIds: schema.plan.benefitIds })
			.from(schema.plan);

		const affected = plans.filter((p) => p.benefitIds.includes(data.id));
		for (const plan of affected) {
			await db
				.update(schema.plan)
				.set({ benefitIds: plan.benefitIds.filter((b) => b !== data.id) })
				.where(eq(schema.plan.id, plan.id));
		}

		await db
			.delete(schema.planBenefit)
			.where(eq(schema.planBenefit.id, data.id));
		return { success: true as const };
	});
