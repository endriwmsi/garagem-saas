import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const getVeiculo = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("veiculos:read")])
	.validator((id: unknown) => (typeof id === "string" ? id : ""))
	.handler(async ({ data: id }) => {
		const [veiculo] = await db
			.select()
			.from(schema.veiculo)
			.where(eq(schema.veiculo.id, id))
			.limit(1);

		if (!veiculo) {
			throw new Error("Veículo não encontrado.");
		}

		return veiculo;
	});
