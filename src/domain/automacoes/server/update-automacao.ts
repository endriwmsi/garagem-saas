import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { updateAutomacaoSchema } from "../schemas/automacao";

export const updateAutomacao = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("automacoes:manage")])
	.validator(updateAutomacaoSchema)
	.handler(async ({ data }) => {
		const [automacao] = await db
			.update(schema.automacao)
			.set({
				tipo: data.tipo,
				estagioId: data.tipo === "estagio" ? data.estagioId : null,
				templateMensagem: data.templateMensagem,
				ativo: data.ativo,
			})
			.where(eq(schema.automacao.id, data.id))
			.returning();

		if (!automacao) {
			throw new Error("Automação não encontrada.");
		}

		return automacao;
	});
