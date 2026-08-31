import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { saldoEstoqueExpr } from "./estoque-saldo";

export const getPeca = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("pecas:read")])
	.validator((id: unknown) => (typeof id === "string" ? id : ""))
	.handler(async ({ data: id }) => {
		const [peca] = await db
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
			.where(eq(schema.peca.id, id))
			.groupBy(schema.peca.id)
			.limit(1);

		if (!peca) {
			throw new Error("Peça não encontrada.");
		}

		return peca;
	});
