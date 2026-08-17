export const SUBSCRIPTION_STATUS_LABELS: Record<string, string> = {
	trial: "Teste",
	pending: "Aguardando pagamento",
	active: "Ativa",
	past_due: "Atrasada",
	canceled: "Cancelada",
	expired: "Expirada",
};

export const SUBSCRIPTION_STATUS_BADGE_CLASSES: Record<string, string> = {
	trial: "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400",
	pending:
		"bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400",
	active:
		"bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400",
	past_due:
		"bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-400",
	canceled: "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400",
	expired: "bg-gray-100 text-gray-700 dark:bg-gray-500/20 dark:text-gray-400",
};
