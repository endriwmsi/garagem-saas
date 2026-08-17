const MONTHS_BY_CYCLE: Record<string, number> = {
	MONTHLY: 1,
	QUARTERLY: 3,
	SEMIANNUALLY: 6,
	ANNUALLY: 12,
};

/** Fim do período corrente a partir de hoje, conforme o ciclo do plano. */
export function addCycleInterval(from: Date, cycle: string): Date {
	const result = new Date(from);
	result.setMonth(result.getMonth() + (MONTHS_BY_CYCLE[cycle] ?? 1));
	return result;
}
