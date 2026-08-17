import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { reorderServicesSchema } from "../schemas/service";

// PATCH em lote ao fim do drag — sem tela de "salvar ordem" separada
// (seção 5.3).
export const reorderServices = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("servicos:update")])
	.validator(reorderServicesSchema)
	.handler(async ({ data }) => {
		for (const item of data.order) {
			await db
				.update(schema.services)
				.set({ order: item.order })
				.where(eq(schema.services.id, item.id));
		}
		return { success: true as const };
	});
