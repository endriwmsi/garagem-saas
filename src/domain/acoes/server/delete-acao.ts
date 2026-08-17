import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { deleteAcaoSchema } from "../schemas/acao";

export const deleteAcao = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("acoes:manage")])
	.validator(deleteAcaoSchema)
	.handler(async ({ data, context }) => {
		const [existing] = await db
			.select({ id: schema.serviceRequest.id })
			.from(schema.serviceRequest)
			.where(eq(schema.serviceRequest.acaoId, data.id))
			.limit(1);

		if (existing) {
			throw new Error(
				"Existem envios vinculados a esta ação — não é possível excluir.",
			);
		}

		await db.delete(schema.acao).where(eq(schema.acao.id, data.id));

		await logAudit({
			userId: context.user.id,
			action: "acoes:delete",
			resource: "acao",
			resourceId: data.id,
		});

		return { success: true as const };
	});
