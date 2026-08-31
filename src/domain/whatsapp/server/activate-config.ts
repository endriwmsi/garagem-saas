import { createServerFn } from "@tanstack/react-start";
import { eq, ne } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { dbTransactional } from "#/core/db/transactional";
import { activateConfigSchema } from "../schemas/config";

/**
 * Troca de provider é atômica — nunca dois `active = true` ao mesmo tempo
 * (reforçado também pelo índice único parcial no schema, isto aqui é só a
 * segunda linha de defesa). Só ativa credencial já testada com sucesso.
 */
export const activateWhatsAppConfig = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("configuracoes:manage")])
	.validator(activateConfigSchema)
	.handler(async ({ data }) => {
		const [config] = await db
			.select()
			.from(schema.whatsappGatewayConfig)
			.where(eq(schema.whatsappGatewayConfig.provider, data.provider))
			.limit(1);

		if (!config) {
			throw new Error("Configure e teste a conexão antes de ativar.");
		}
		if (!config.lastTestOk) {
			throw new Error(
				"Teste a conexão com sucesso antes de ativar este provider.",
			);
		}

		return dbTransactional.transaction(async (tx) => {
			await tx
				.update(schema.whatsappGatewayConfig)
				.set({ active: false })
				.where(ne(schema.whatsappGatewayConfig.id, config.id));

			const [activated] = await tx
				.update(schema.whatsappGatewayConfig)
				.set({ active: true })
				.where(eq(schema.whatsappGatewayConfig.id, config.id))
				.returning();

			return activated;
		});
	});
