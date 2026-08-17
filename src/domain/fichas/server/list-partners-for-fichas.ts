import { createServerFn } from "@tanstack/react-start";
import { asc, eq } from "drizzle-orm";
import { requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

// Filtro "Parceiro" na tela de fichas — todos os members, mesmo os que
// nunca enviaram solicitação (tela mostra mensagem própria pra esse caso
// em vez de simplesmente ocultar o parceiro do combobox).
export const listPartnersForFichas = createServerFn({ method: "GET" })
	.middleware([requirePermission("fichas:read")])
	.handler(async () => {
		return db
			.select({
				id: schema.user.id,
				name: schema.user.name,
				email: schema.user.email,
			})
			.from(schema.user)
			.where(eq(schema.user.accountType, "member"))
			.orderBy(asc(schema.user.name));
	});
