import type { schema } from "#/core/db";

type Service = typeof schema.services.$inferSelect;

export const SERVICE_STATUS_BADGE_CLASSES = {
	active:
		"bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 rounded-sm border border-emerald-200 dark:border-emerald-500/40",
	inactive:
		"bg-gray-100 text-gray-700 dark:bg-gray-500/20 dark:text-gray-400 rounded-sm border border-gray-200 dark:border-gray-500/40",
} as const;

export const SERVICE_CATEGORY_LABELS: Record<Service["category"], string> = {
	servicos: "Serviço",
	consultas: "Consulta",
};

export const SERVICE_CATEGORY_BADGE_CLASSES: Record<
	Service["category"],
	string
> = {
	servicos:
		"bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-400 rounded-sm border border-blue-200 dark:border-blue-500/40",
	consultas:
		"bg-purple-100 text-purple-700 dark:bg-purple-500/20 dark:text-purple-400 rounded-sm border border-purple-200 dark:border-purple-500/40",
};

// Uma entrada por capacidade booleana do serviço (catalog.ts) — badge só
// aparece quando o flag está ligado, então a ordem aqui é a ordem de exibição.
export const SERVICE_FEATURE_BADGES: Array<{
	key: keyof Service;
	label: string;
	className: string;
}> = [
	{
		key: "publicLinkEnabled",
		label: "Link público",
		className:
			"bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-400 rounded-sm border border-sky-200 dark:border-sky-500/40",
	},
	{
		key: "requiresSignature",
		label: "Assinatura",
		className:
			"bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-400 rounded-sm border border-violet-200 dark:border-violet-500/40",
	},
	{
		key: "requiresDocument",
		label: "Documento físico",
		className:
			"bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400 rounded-sm border border-amber-200 dark:border-amber-500/40",
	},
	{
		key: "documentTemplateUrl",
		label: "Modelo para assinar",
		className:
			"bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400 rounded-sm border border-rose-200 dark:border-rose-500/40",
	},
	{
		key: "allowsSuccessPayment",
		label: "Pagamento no sucesso",
		className:
			"bg-teal-100 text-teal-700 dark:bg-teal-500/20 dark:text-teal-400 rounded-sm border border-teal-200 dark:border-teal-500/40",
	},
	{
		key: "requiresAcao",
		label: "Requer ação",
		className:
			"bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-400 rounded-sm border border-orange-200 dark:border-orange-500/40",
	},
	{
		key: "allowsPlanilhaUpload",
		label: "Importa planilha",
		className:
			"bg-cyan-100 text-cyan-700 dark:bg-cyan-500/20 dark:text-cyan-400 rounded-sm border border-cyan-200 dark:border-cyan-500/40",
	},
];
