import { createServerFn } from "@tanstack/react-start";
import { asc } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

// Versão sem gate de permissão de `listBenefits` — members precisam ler o
// catálogo pra montar o comparativo check/X na tela de assinatura, mas não
// têm `roleId` (só seats passam por `requirePermission`), mesma razão de
// `listActivePlans` existir separado de `listPlans`.
export const getBenefitsCatalog = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.handler(async () => {
		return db
			.select()
			.from(schema.planBenefit)
			.orderBy(asc(schema.planBenefit.displayOrder));
	});
