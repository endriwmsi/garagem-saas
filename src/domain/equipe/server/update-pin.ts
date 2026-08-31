import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { hashPin } from "../lib/pin";
import { updatePinSchema } from "../schemas/funcionario";

export const updatePin = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("equipe:manage_salario")])
	.validator(updatePinSchema)
	.handler(async ({ data }) => {
		const pinHash = await hashPin(data.pin);

		const [funcionario] = await db
			.update(schema.funcionario)
			.set({ pinHash })
			.where(eq(schema.funcionario.userId, data.userId))
			.returning();

		if (!funcionario) {
			throw new Error("Funcionário não encontrado.");
		}

		return { ok: true };
	});
