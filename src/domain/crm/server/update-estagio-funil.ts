import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { updateEstagioFunilSchema } from "../schemas/estagio";

export const updateEstagioFunil = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("crm:manage")])
	.validator(updateEstagioFunilSchema)
	.handler(async ({ data }) => {
		const [estagio] = await db
			.update(schema.estagioFunil)
			.set({ nome: data.nome, cor: data.cor })
			.where(eq(schema.estagioFunil.id, data.id))
			.returning();

		if (!estagio) {
			throw new Error("Estágio não encontrado.");
		}

		return estagio;
	});
