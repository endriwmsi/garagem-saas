import { db, schema } from "#/core/db";

/**
 * Bloqueio de criação por fim de ciclo de cobrança do contrato (distinto do
 * JWT de licença) — `creationBlockedAt` é setado pelo cron diário
 * (`check-license-cycle.ts`) quando `license_cycle.cycleEndsAt` é
 * ultrapassada. Vale para todo mundo, inclusive Owner (por isso é chamada
 * solta no handler, não `requirePermission`): a regra é sobre o contratante
 * como um todo, não sobre permissão individual. Exclusão de usuário não passa
 * por aqui — é o único caminho liberado pra resolver a situação.
 */
export async function requireCreationAllowed(): Promise<void> {
	const [row] = await db
		.select({ creationBlockedAt: schema.licenseCycle.creationBlockedAt })
		.from(schema.licenseCycle)
		.limit(1);

	if (row?.creationBlockedAt) {
		throw new Error(
			"Criação de novos registros está temporariamente bloqueada. Contate o suporte para regularizar o plano contratado.",
		);
	}
}
