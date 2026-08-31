import { createServerFn } from "@tanstack/react-start";
import { count, eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { deleteEstagioSchema } from "../schemas/estagio";

export const deleteEstagio = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("crm:manage")])
	.validator(deleteEstagioSchema)
	.handler(async ({ data }) => {
		const [{ total }] = await db
			.select({ total: count() })
			.from(schema.ordemServico)
			.where(eq(schema.ordemServico.estagioId, data.id));

		if (total > 0) {
			throw new Error(
				`Não é possível excluir: ${total} ordem(ns) de serviço estão neste estágio.`,
			);
		}

		await db
			.delete(schema.estagioFunil)
			.where(eq(schema.estagioFunil.id, data.id));
		return { success: true as const };
	});
