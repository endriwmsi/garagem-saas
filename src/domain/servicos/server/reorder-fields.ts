import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { reorderFieldsSchema } from "../schemas/service";

export const reorderFields = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("servicos:update")])
	.validator(reorderFieldsSchema)
	.handler(async ({ data }) => {
		for (const item of data.order) {
			await db
				.update(schema.formField)
				.set({ order: item.order })
				.where(eq(schema.formField.id, item.id));
		}
		return { success: true as const };
	});
