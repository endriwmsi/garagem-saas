import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { updateVeiculoSchema } from "../schemas/veiculo";

export const updateVeiculo = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("veiculos:update")])
	.validator(updateVeiculoSchema)
	.handler(async ({ data }) => {
		const [veiculo] = await db
			.update(schema.veiculo)
			.set({
				clienteId: data.clienteId,
				placa: data.placa.toUpperCase(),
				modelo: data.modelo,
				marca: data.marca || null,
				ano: data.ano ?? null,
				km: data.km ?? null,
			})
			.where(eq(schema.veiculo.id, data.id))
			.returning();

		if (!veiculo) {
			throw new Error("Veículo não encontrado.");
		}

		return veiculo;
	});
