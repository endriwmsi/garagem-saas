import { createServerFn } from "@tanstack/react-start";
import { desc, eq } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const getLatestAcoes = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.handler(async () => {
		return db
			.select({
				id: schema.acao.id,
				nome: schema.acao.nome,
				statusSpc: schema.acao.statusSpc,
				statusBoaVista: schema.acao.statusBoaVista,
				statusSerasa: schema.acao.statusSerasa,
				statusCenprotNacional: schema.acao.statusCenprotNacional,
				statusCenprotSp: schema.acao.statusCenprotSp,
				updatedAt: schema.acao.updatedAt,
			})
			.from(schema.acao)
			.where(eq(schema.acao.visivel, true))
			.orderBy(desc(schema.acao.updatedAt))
			.limit(5);
	});
