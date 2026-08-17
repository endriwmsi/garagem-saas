export const STATUS_LABELS = {
	all: "Todos",
	pending: "Pendente",
	processing: "Em processamento",
	completed: "Concluído",
	cancelled: "Cancelado",
	rejected: "Rejeitado",
} as const;

export const PAYMENT_STATUS_LABELS = {
	all: "Todos",
	pending: "Pendente",
	confirmed: "Confirmado",
	overdue: "Atrasado",
	refunded: "Reembolsado",
	failed: "Falhou",
} as const;

export const STATUS_BADGE_CLASSNAME: Record<string, string> = {
	pending:
		"border-amber-200/60 bg-amber-50/50 text-amber-700 dark:border-amber-900/30 dark:bg-amber-950/20 dark:text-amber-400",
	processing:
		"border-blue-200/60 bg-blue-50/50 text-blue-700 dark:border-blue-900/30 dark:bg-blue-950/20 dark:text-blue-400",
	completed:
		"border-emerald-200/60 bg-emerald-50/50 text-emerald-700 dark:border-emerald-900/30 dark:bg-emerald-950/20 dark:text-emerald-400",
	cancelled: "border-muted-foreground/20 bg-muted/50 text-muted-foreground",
	rejected:
		"border-red-200/60 bg-red-50/50 text-red-700 dark:border-red-900/30 dark:bg-red-950/20 dark:text-red-400",
};

export const PAYMENT_STATUS_BADGE_CLASSNAME: Record<string, string> = {
	pending:
		"border-amber-200/60 bg-amber-50/50 text-amber-700 dark:border-amber-900/30 dark:bg-amber-950/20 dark:text-amber-400",
	confirmed:
		"border-emerald-200/60 bg-emerald-50/50 text-emerald-700 dark:border-emerald-900/30 dark:bg-emerald-950/20 dark:text-emerald-400",
	overdue:
		"border-red-200/60 bg-red-50/50 text-red-700 dark:border-red-900/30 dark:bg-red-950/20 dark:text-red-400",
	refunded:
		"border-blue-200/60 bg-blue-50/50 text-blue-700 dark:border-blue-900/30 dark:bg-blue-950/20 dark:text-blue-400",
	failed:
		"border-red-200/60 bg-red-50/50 text-red-700 dark:border-red-900/30 dark:bg-red-950/20 dark:text-red-400",
};
