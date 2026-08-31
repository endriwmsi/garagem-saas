import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const listAutomacoes = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("automacoes:read")])
	.handler(async () => {
		return db
			.select({
				id: schema.automacao.id,
				tipo: schema.automacao.tipo,
				estagioId: schema.automacao.estagioId,
				estagioNome: schema.estagioFunil.nome,
				templateMensagem: schema.automacao.templateMensagem,
				ativo: schema.automacao.ativo,
				createdAt: schema.automacao.createdAt,
			})
			.from(schema.automacao)
			.leftJoin(
				schema.estagioFunil,
				eq(schema.automacao.estagioId, schema.estagioFunil.id),
			);
	});
