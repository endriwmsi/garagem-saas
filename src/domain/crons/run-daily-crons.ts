import { checkAcaoPaymentPending } from "./check-acao-payment-pending";
import { checkLicenseCycle } from "./check-license-cycle";
import { checkSubscriptionExpiration } from "./check-subscription-expiration";
import { checkUserInactivity } from "./check-user-inactivity";
import { promoteCommissions } from "./promote-commissions";

/**
 * Ponto de entrada único chamado pelo `scheduled()` do Worker (seção 9).
 * Roda os crons diários em sequência, isolados por try/catch — falha
 * de um não deve impedir os outros de rodar. Erros vão pro log do Worker
 * (`wrangler tail` / Dashboard), sem retry automático explícito.
 */
export async function runDailyCrons(): Promise<void> {
	const jobs: Array<{ name: string; run: () => Promise<unknown> }> = [
		{ name: "promote-commissions", run: promoteCommissions },
		{ name: "check-subscription-expiration", run: checkSubscriptionExpiration },
		{ name: "check-user-inactivity", run: checkUserInactivity },
		{ name: "check-license-cycle", run: checkLicenseCycle },
		{ name: "check-acao-payment-pending", run: checkAcaoPaymentPending },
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
