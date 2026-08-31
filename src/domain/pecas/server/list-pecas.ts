import { createServerFn } from "@tanstack/react-start";
import { desc, eq, ilike, or } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { listPecasSearchSchema } from "../schemas/peca";
import { saldoEstoqueExpr } from "./estoque-saldo";

export const listPecas = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("pecas:read")])
	.validator(listPecasSearchSchema)
	.handler(async ({ data }) => {
		const term = data.search.trim();

		return db
			.select({
				id: schema.peca.id,
				nome: schema.peca.nome,
				codigo: schema.peca.codigo,
				categoria: schema.peca.categoria,
				precoCustoCentavos: schema.peca.precoCustoCentavos,
				margemTipo: schema.peca.margemTipo,
				margemValor: schema.peca.margemValor,
				precoVendaCentavos: schema.peca.precoVendaCentavos,
				isActive: schema.peca.isActive,
				createdAt: schema.peca.createdAt,
				saldo: saldoEstoqueExpr,
			})
			.from(schema.peca)
			.leftJoin(
				schema.movimentacaoEstoque,
				eq(schema.movimentacaoEstoque.pecaId, schema.peca.id),
			)
			.where(
				term
					? or(
							ilike(schema.peca.nome, `%${term}%`),
							ilike(schema.peca.codigo, `%${term}%`),
						)
					: undefined,
			)
			.groupBy(schema.peca.id)
			.orderBy(desc(schema.peca.createdAt));
	});
