import { createServerFn } from "@tanstack/react-start";
import { getLicense } from "#/core/license/index";
import { syncLicenseState } from "#/core/license/sync-state";

/**
 * Usada pelo `beforeLoad` da área admin. Retorna `null` em vez de lançar
 * quando a licença não pôde ser decodificada — evita derrubar a instalação
 * inteira por uma `LICENSE_KEY` ausente/mal configurada; a UI decide o que
 * fazer com `null` (hoje: deixa passar, já que decisões de bloqueio ficam a
 * cargo de instalações com licença de fato configurada).
 */
export const getLicenseStatus = createServerFn({ method: "GET" }).handler(
	async () => {
		try {
			const license = await getLicense();
			await syncLicenseState();
			return license;
		} catch {
			return null;
		}
	},
);
