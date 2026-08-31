import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { getInstanceSettingsRow } from "../lib/get-instance-settings-row";
import { updateValorHoraSchema } from "../schemas/configuracoes";

export const updateValorHora = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("configuracoes:manage")])
	.validator(updateValorHoraSchema)
	.handler(async ({ data }) => {
		const row = await getInstanceSettingsRow();
		if (!row) {
			throw new Error(
				"Instalação sem configuração inicial — contate o suporte.",
			);
		}

		const [updated] = await db
			.update(schema.instanceSettings)
			.set({ valorHoraCentavos: data.valorHoraCentavos })
			.where(eq(schema.instanceSettings.id, row.id))
			.returning();

		return updated;
	});
