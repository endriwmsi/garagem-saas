import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { deleteServiceSchema } from "../schemas/service";

export const deleteService = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("servicos:delete")])
	.validator(deleteServiceSchema)
	.handler(async ({ data }) => {
		// form_field tem onDelete: "cascade" — apagar o serviço já limpa os campos.
		await db.delete(schema.services).where(eq(schema.services.id, data.id));
		return { success: true as const };
	});
