import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { deleteVeiculoSchema } from "../schemas/veiculo";

export const deleteVeiculo = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("veiculos:delete")])
	.validator(deleteVeiculoSchema)
	.handler(async ({ data }) => {
		await db.delete(schema.veiculo).where(eq(schema.veiculo.id, data.id));
		return { success: true as const };
	});
