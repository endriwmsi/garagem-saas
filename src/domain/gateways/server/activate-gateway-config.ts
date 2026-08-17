import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { requirePermission } from "#/core/auth/middleware";
import { schema } from "#/core/db";
import { dbTransactional } from "#/core/db/transactional";
import { gatewayProviderSchema } from "../schemas/gateway-config";

/**
 * Ativa um gateway, desativando automaticamente o que estivesse ativo antes
 * — exatamente um por vez (reforçado também por índice único parcial em
 * `payment_gateway_config`, isto aqui é o que garante a troca ser atômica).
 * Bloqueia ativar um provider que nunca passou num teste de conexão OK
 * (`test-gateway-connection`), pra não trocar pra uma credencial não
 * validada e derrubar o recebimento de pagamentos.
 */
export const activateGatewayConfig = createServerFn({ method: "POST" })
	.middleware([requirePermission("configuracoes:manage")])
	.validator(gatewayProviderSchema)
	.handler(async ({ data: provider, context }) => {
		await dbTransactional.transaction(async (tx) => {
			const [target] = await tx
				.select()
				.from(schema.paymentGatewayConfig)
				.where(eq(schema.paymentGatewayConfig.provider, provider))
				.limit(1);

			if (!target) {
				throw new Error("Configure as credenciais antes de ativar.");
			}
			if (!target.lastTestOk) {
				throw new Error(
					"Teste a conexão com sucesso antes de ativar este gateway.",
				);
			}

			await tx
				.update(schema.paymentGatewayConfig)
				.set({ active: false })
				.where(eq(schema.paymentGatewayConfig.active, true));

			await tx
				.update(schema.paymentGatewayConfig)
				.set({ active: true })
				.where(eq(schema.paymentGatewayConfig.id, target.id));
		});

		await logAudit({
			userId: context.user.id,
			action: "configuracoes:manage",
			resource: "payment_gateway_config",
			resourceId: provider,
			metadata: { activatedProvider: provider },
		});

		return { success: true as const };
	});
