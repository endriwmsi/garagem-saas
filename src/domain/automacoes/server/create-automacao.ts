import { createServerFn } from "@tanstack/react-start";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { createAutomacaoSchema } from "../schemas/automacao";

export const createAutomacao = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("automacoes:manage")])
	.validator(createAutomacaoSchema)
	.handler(async ({ data }) => {
		const [automacao] = await db
			.insert(schema.automacao)
			.values({
				tipo: data.tipo,
				estagioId: data.tipo === "estagio" ? data.estagioId : null,
				templateMensagem: data.templateMensagem,
				ativo: data.ativo,
			})
			.returning();

		return automacao;
	});
