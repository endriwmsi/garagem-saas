import { createServerFn } from "@tanstack/react-start";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { createMovimentacaoSchema } from "../schemas/peca";

export const createMovimentacao = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("estoque:manage")])
	.validator(createMovimentacaoSchema)
	.handler(async ({ data }) => {
		const [movimentacao] = await db
			.insert(schema.movimentacaoEstoque)
			.values({
				pecaId: data.pecaId,
				tipo: data.tipo,
				quantidade: data.quantidade,
				motivo: data.motivo || null,
			})
			.returning();

		return movimentacao;
	});
