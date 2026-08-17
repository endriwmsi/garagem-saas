import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { reorderBenefitsSchema } from "../schemas/benefit";

// PATCH em lote ao fim do drag — sem tela de "salvar ordem" separada
// (mesmo padrão de `reorder-services.ts`).
export const reorderBenefits = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("planos:manage")])
	.validator(reorderBenefitsSchema)
	.handler(async ({ data }) => {
		for (const item of data.order) {
			await db
				.update(schema.planBenefit)
				.set({ displayOrder: item.displayOrder })
				.where(eq(schema.planBenefit.id, item.id));
		}
		return { success: true as const };
	});
