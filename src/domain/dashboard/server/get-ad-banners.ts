import { createServerFn } from "@tanstack/react-start";
import { asc, eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

// Feed público (member + seat) — todos os banners ativos, incluindo os
// obrigatórios, ordenados pra exibição no carrossel.
export const getActiveAdBanners = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.handler(async () => {
		return db
			.select()
			.from(schema.adBanner)
			.where(eq(schema.adBanner.active, true))
			.orderBy(asc(schema.adBanner.order), asc(schema.adBanner.createdAt));
	});

// Listagem de gestão — só quem administra conteúdo, e nunca inclui banners
// `isRequired` (não podem ser editados/excluídos pela UI, então nem aparecem).
export const listAdBanners = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("conteudo:manage")])
	.handler(async () => {
		return db
			.select()
			.from(schema.adBanner)
			.where(eq(schema.adBanner.isRequired, false))
			.orderBy(asc(schema.adBanner.order), asc(schema.adBanner.createdAt));
	});
