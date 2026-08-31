import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { updateRemuneracaoSchema } from "../schemas/funcionario";

export const updateRemuneracao = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("equipe:manage_salario")])
	.validator(updateRemuneracaoSchema)
	.handler(async ({ data }) => {
		const [funcionario] = await db
			.update(schema.funcionario)
			.set({
				salarioFixoCentavos: data.salarioFixoCentavos,
				valorHoraCentavos: data.valorHoraCentavos,
			})
			.where(eq(schema.funcionario.userId, data.userId))
			.returning();

		if (!funcionario) {
			throw new Error("Funcionário não encontrado.");
		}

		return funcionario;
	});
