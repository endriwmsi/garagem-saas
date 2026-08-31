import { createServerFn } from "@tanstack/react-start";
import { desc } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { createEstagioSchema } from "../schemas/estagio";

export const createEstagio = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("crm:manage")])
	.validator(createEstagioSchema)
	.handler(async ({ data }) => {
		const [last] = await db
			.select({ ordem: schema.estagioFunil.ordem })
			.from(schema.estagioFunil)
			.orderBy(desc(schema.estagioFunil.ordem))
			.limit(1);

		const [estagio] = await db
			.insert(schema.estagioFunil)
			.values({
				nome: data.nome,
				cor: data.cor,
				ordem: (last?.ordem ?? -1) + 1,
			})
			.returning();

		return estagio;
	});
