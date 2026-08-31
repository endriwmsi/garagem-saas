import { createServerFn } from "@tanstack/react-start";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { createVeiculoSchema } from "../schemas/veiculo";

export const createVeiculo = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("veiculos:create")])
	.validator(createVeiculoSchema)
	.handler(async ({ data }) => {
		const [veiculo] = await db
			.insert(schema.veiculo)
			.values({
				clienteId: data.clienteId,
				placa: data.placa.toUpperCase(),
				modelo: data.modelo,
				marca: data.marca || null,
				ano: data.ano ?? null,
				km: data.km ?? null,
			})
			.returning();

		return veiculo;
	});
