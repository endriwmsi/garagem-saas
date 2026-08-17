import { createServerFn } from "@tanstack/react-start";
import { asc, eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { requireCreationAllowed } from "#/core/license/cycle";
import {
	createAssociacaoSchema,
	deleteAssociacaoSchema,
	updateAssociacaoSchema,
} from "../schemas/associacao";

// Gestão de associações usa a mesma permissão `servicos:*` — faz parte da
// mesma área administrativa do catálogo (seção 5.3).
export const listAssociacoes = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("servicos:read")])
	.handler(async () => {
		return db
			.select()
			.from(schema.associacao)
			.orderBy(asc(schema.associacao.nome));
	});

export const createAssociacao = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("servicos:create")])
	.validator(createAssociacaoSchema)
	.handler(async ({ data }) => {
		await requireCreationAllowed();

		const [row] = await db.insert(schema.associacao).values(data).returning();
		return row;
	});

export const updateAssociacao = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("servicos:update")])
	.validator(updateAssociacaoSchema)
	.handler(async ({ data }) => {
		const [row] = await db
			.update(schema.associacao)
			.set({ nome: data.nome, cnpj: data.cnpj })
			.where(eq(schema.associacao.id, data.id))
			.returning();
		return row;
	});

export const deleteAssociacao = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("servicos:delete")])
	.validator(deleteAssociacaoSchema)
	.handler(async ({ data }) => {
		await db.delete(schema.associacao).where(eq(schema.associacao.id, data.id));
		return { success: true as const };
	});
