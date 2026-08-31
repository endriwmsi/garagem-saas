import { createServerFn } from "@tanstack/react-start";
import { desc, eq, ilike, or } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { listVeiculosSearchSchema } from "../schemas/veiculo";

export const listVeiculos = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("veiculos:read")])
	.validator(listVeiculosSearchSchema)
	.handler(async ({ data }) => {
		const term = data.search.trim();

		return db
			.select({
				id: schema.veiculo.id,
				clienteId: schema.veiculo.clienteId,
				clienteNome: schema.cliente.nome,
				placa: schema.veiculo.placa,
				modelo: schema.veiculo.modelo,
				marca: schema.veiculo.marca,
				ano: schema.veiculo.ano,
				km: schema.veiculo.km,
				createdAt: schema.veiculo.createdAt,
			})
			.from(schema.veiculo)
			.innerJoin(
				schema.cliente,
				eq(schema.veiculo.clienteId, schema.cliente.id),
			)
			.where(
				term
					? or(
							ilike(schema.veiculo.placa, `%${term}%`),
							ilike(schema.veiculo.modelo, `%${term}%`),
							ilike(schema.cliente.nome, `%${term}%`),
						)
					: undefined,
			)
			.orderBy(desc(schema.veiculo.createdAt));
	});

export const listVeiculosByCliente = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("veiculos:read")])
	.validator((clienteId: unknown) =>
		typeof clienteId === "string" ? clienteId : "",
	)
	.handler(async ({ data: clienteId }) => {
		return db
			.select()
			.from(schema.veiculo)
			.where(eq(schema.veiculo.clienteId, clienteId))
			.orderBy(desc(schema.veiculo.createdAt));
	});
