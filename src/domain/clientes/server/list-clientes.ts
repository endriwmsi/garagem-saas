import { createServerFn } from "@tanstack/react-start";
import { desc, ilike, or } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { listClientesSearchSchema } from "../schemas/cliente";

export const listClientes = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("clientes:read")])
	.validator(listClientesSearchSchema)
	.handler(async ({ data }) => {
		const term = data.search.trim();

		return db
			.select()
			.from(schema.cliente)
			.where(
				term
					? or(
							ilike(schema.cliente.nome, `%${term}%`),
							ilike(schema.cliente.telefone, `%${term}%`),
							ilike(schema.cliente.documento, `%${term}%`),
						)
					: undefined,
			)
			.orderBy(desc(schema.cliente.createdAt));
	});
