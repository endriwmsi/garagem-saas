import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { calcularPrecoVenda } from "../lib/preco-venda";
import { updatePecaSchema } from "../schemas/peca";

export const updatePeca = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("pecas:update")])
	.validator(updatePecaSchema)
	.handler(async ({ data }) => {
		const [peca] = await db
			.update(schema.peca)
			.set({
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
			.where(eq(schema.peca.id, data.id))
			.returning();

		if (!peca) {
			throw new Error("Peça não encontrada.");
		}

		return peca;
	});
