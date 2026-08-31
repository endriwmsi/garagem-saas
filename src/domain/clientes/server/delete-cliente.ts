import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { deleteClienteSchema } from "../schemas/cliente";

export const deleteCliente = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("clientes:delete")])
	.validator(deleteClienteSchema)
	.handler(async ({ data }) => {
		await db.delete(schema.cliente).where(eq(schema.cliente.id, data.id));
		return { success: true as const };
	});
