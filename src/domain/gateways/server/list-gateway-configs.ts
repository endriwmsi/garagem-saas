import { createServerFn } from "@tanstack/react-start";
import { requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

/**
 * Lista os gateways já configurados — nunca devolve a credencial do
 * provider em claro (só metadados de status), usada tanto pela tela
 * `/integracoes` (badge de status por card) quanto pela tela de detalhe de
 * cada provider. `webhookSecret` vem incluso porque não é segredo do
 * provider, é gerado por nós — o contratante precisa dele repetidamente pra
 * colar no painel do gateway, não só no momento em que salva.
 */
export const listGatewayConfigs = createServerFn({ method: "GET" })
	.middleware([requirePermission("configuracoes:manage")])
	.handler(async () => {
		const rows = await db
			.select({
				provider: schema.paymentGatewayConfig.provider,
				active: schema.paymentGatewayConfig.active,
				webhookSecret: schema.paymentGatewayConfig.webhookSecret,
				lastTestedAt: schema.paymentGatewayConfig.lastTestedAt,
				lastTestOk: schema.paymentGatewayConfig.lastTestOk,
				updatedAt: schema.paymentGatewayConfig.updatedAt,
			})
			.from(schema.paymentGatewayConfig);

		return rows;
	});
