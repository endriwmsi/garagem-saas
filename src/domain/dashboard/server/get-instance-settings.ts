import { createServerFn } from "@tanstack/react-start";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { getInstanceSettingsRow } from "../lib/get-instance-settings-row";

export const getInstanceSettings = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("configuracoes:manage")])
	.handler(async () => {
		return getInstanceSettingsRow();
	});

/**
 * Só o valor da hora trabalhada, sem gate de `configuracoes:manage` — usado
 * pelo form de OS (qualquer seat com `ordens_servico:create`) pra prever o
 * preço do item cobrado por tempo antes de salvar. O cálculo definitivo é
 * sempre refeito no servidor em `create-ordem-servico.ts`, nunca confia
 * neste preview.
 */
export const getValorHoraCentavos = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.handler(async () => {
		const row = await getInstanceSettingsRow();
		return row?.valorHoraCentavos ?? 0;
	});
