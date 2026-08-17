export type OrgaoStatus =
	| "aguardando_baixas"
	| "baixas_iniciadas"
	| "baixas_completas";

export const ORGAO_STATUS_LABEL: Record<OrgaoStatus, string> = {
	aguardando_baixas: "Aguardando Baixas",
	baixas_iniciadas: "Baixas Iniciadas",
	baixas_completas: "Baixas Completas",
};

export const ORGAO_STATUS_ORDER: OrgaoStatus[] = [
	"aguardando_baixas",
	"baixas_iniciadas",
	"baixas_completas",
];

// Cor sólida do "dot" da legenda — mais saturada que o fundo pálido do
// badge (ORGAO_STATUS_BADGE_CLASSES), que fica ilegível como bolinha de 8px.
export const ORGAO_STATUS_DOT_CLASSES: Record<OrgaoStatus, string> = {
	aguardando_baixas: "bg-amber-500 dark:bg-amber-400",
	baixas_iniciadas: "bg-blue-500 dark:bg-blue-400",
	baixas_completas: "bg-emerald-500 dark:bg-emerald-400",
};

export const ORGAO_STATUS_BADGE_CLASSES: Record<OrgaoStatus, string> = {
	aguardando_baixas:
		"bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400 border border-amber-300 dark:border-amber-600 rounded-sm",
	baixas_iniciadas:
		"bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400 border border-blue-300 dark:border-blue-600 rounded-sm",
	baixas_completas:
		"bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-600 rounded-sm",
};

export const VISIBILITY_BADGE_CLASSES = {
	visible:
		"bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-600 rounded-sm",
	hidden:
		"bg-gray-100 text-gray-700 dark:bg-gray-500/20 dark:text-gray-400 border border-gray-300 dark:border-gray-600 rounded-sm",
} as const;

export const ENVIOS_BADGE_CLASSES = {
	allowed:
		"bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-600 rounded-sm",
	blocked:
		"bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400 border border-red-300 dark:border-red-600 rounded-sm",
} as const;
