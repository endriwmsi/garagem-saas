import { createServerFn } from "@tanstack/react-start";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { calcularPrecoVenda } from "../lib/preco-venda";
import { createPecaSchema } from "../schemas/peca";

export const createPeca = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("pecas:create")])
	.validator(createPecaSchema)
	.handler(async ({ data }) => {
		const [peca] = await db
			.insert(schema.peca)
			.values({
				nome: data.nome,
				codigo: data.codigo || null,
				categoria: data.categoria || null,
				precoCustoCentavos: data.precoCustoCentavos,
				margemTipo: data.margemTipo,
				margemValor: data.margemValor,
				precoVendaCentavos: calcularPrecoVenda(
					data.precoCustoCentavos,
					data.margemTipo,
					data.margemValor,
				),
			})
			.returning();

		return peca;
	});
