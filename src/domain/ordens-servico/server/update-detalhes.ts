import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { updateDetalhesSchema } from "../schemas/update-detalhes";

export const updateDetalhes = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("ordens_servico:update")])
	.validator(updateDetalhesSchema)
	.handler(async ({ data }) => {
		const [ordemServico] = await db
			.update(schema.ordemServico)
			.set({
				mecanicoResponsavelId: data.mecanicoResponsavelId || null,
				diagnostico: data.diagnostico || null,
				descricaoAprovacao: data.descricaoAprovacao || null,
				prazoEstimado: data.prazoEstimado ? new Date(data.prazoEstimado) : null,
			})
			.where(eq(schema.ordemServico.id, data.id))
			.returning();

		if (!ordemServico) {
			throw new Error("Ordem de serviço não encontrada.");
		}

		return ordemServico;
	});
