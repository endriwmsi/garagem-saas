import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { reorderEstagiosSchema } from "../schemas/estagio";

export const reorderEstagios = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("crm:manage")])
	.validator(reorderEstagiosSchema)
	.handler(async ({ data }) => {
		for (const item of data.order) {
			await db
				.update(schema.estagioFunil)
				.set({ ordem: item.ordem })
				.where(eq(schema.estagioFunil.id, item.id));
		}
		return { success: true as const };
	});
