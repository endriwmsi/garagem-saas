import { createServerFn } from "@tanstack/react-start";
import { asc } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

// Filtro por serviço na tela de fichas — inclui inativos (um cliente
// histórico pode pertencer a um serviço já desativado), por isso não
// reaproveita `listActiveServices`. Só `authMiddleware` (não `servicos:read`)
// porque o Operador tem `fichas:read` mas não necessariamente `servicos:read`
// — ele só precisa do essencial para filtrar/decidir o tipo de extração.
export const listServicesForFichas = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.handler(async () => {
		return db
			.select({
				id: schema.services.id,
				title: schema.services.title,
				requiresDocument: schema.services.requiresDocument,
				requiresSignature: schema.services.requiresSignature,
			})
			.from(schema.services)
			.orderBy(asc(schema.services.title));
	});
