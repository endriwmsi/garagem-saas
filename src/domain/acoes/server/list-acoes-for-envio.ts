import { createServerFn } from "@tanstack/react-start";
import { and, desc, eq } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

/**
 * Ações disponíveis para vincular a um envio na hora da criação — só
 * `authMiddleware` (members não têm `roleId`/permissões de seat), filtradas
 * por `visivel` e `permiteEnvios` (seção 5.5).
 */
export const listAcoesForEnvio = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.handler(async () => {
		return db
			.select({ id: schema.acao.id, nome: schema.acao.nome })
			.from(schema.acao)
			.where(
				and(eq(schema.acao.visivel, true), eq(schema.acao.permiteEnvios, true)),
			)
			.orderBy(desc(schema.acao.createdAt));
	});
