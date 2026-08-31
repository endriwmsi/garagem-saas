import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const getCliente = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("clientes:read")])
	.validator((id: unknown) => (typeof id === "string" ? id : ""))
	.handler(async ({ data: id }) => {
		const [cliente] = await db
			.select()
			.from(schema.cliente)
			.where(eq(schema.cliente.id, id))
			.limit(1);

		if (!cliente) {
			throw new Error("Cliente não encontrado.");
		}

		return cliente;
	});
