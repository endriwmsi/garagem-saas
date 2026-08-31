import { checkAniversarioCliente } from "./check-aniversario-cliente";
import { checkManutencaoRecorrente } from "./check-manutencao-recorrente";

/**
 * Ponto de entrada único chamado pelo `scheduled()` do Worker (seção 9).
 * Roda os crons diários em sequência, isolados por try/catch — falha
 * de um não deve impedir os outros de rodar. Erros vão pro log do Worker
 * (`wrangler tail` / Dashboard), sem retry automático explícito.
 */
export async function runDailyCrons(): Promise<void> {
	const jobs: Array<{ name: string; run: () => Promise<unknown> }> = [
		{ name: "aniversario-cliente", run: checkAniversarioCliente },
		{ name: "manutencao-recorrente", run: checkManutencaoRecorrente },
	];

	for (const job of jobs) {
		try {
			const result = await job.run();
			console.log(`[cron:${job.name}] ok`, result);
		} catch (error) {
			console.error(`[cron:${job.name}] failed`, error);
		}
	}
}
