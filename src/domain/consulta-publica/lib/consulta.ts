import {
	formatCNPJ,
	formatCPF,
	unformatDocument,
} from "#/shared/components/ui/document-input";
import type { CustomerStatus, OrgaoStatus } from "../types/consulta";

export const STATUS_LABEL: Record<CustomerStatus, string> = {
	aguardando: "Aguardando",
	em_analise: "Em análise",
	aprovado: "Aprovado",
	reprovado: "Reprovado",
	baixas_iniciadas: "Baixas iniciadas",
	baixas_completas: "Baixas completas",
	baixas_negadas: "Baixas negadas",
	entrar_em_contato: "Entrar em contato",
};

export const ORGAO_STATUS_LABEL: Record<OrgaoStatus, string> = {
	aguardando_baixas: "Aguardando",
	baixas_iniciadas: "Em andamento",
	baixas_completas: "Concluída",
};

export const ORGAO_FIELDS = [
	{ field: "spc", label: "SPC", column: "statusSpc" },
	{ field: "boaVista", label: "Boa Vista", column: "statusBoaVista" },
	{ field: "serasa", label: "Serasa", column: "statusSerasa" },
	{
		field: "cenprotNacional",
		label: "Cenprot Nacional",
		column: "statusCenprotNacional",
	},
	{ field: "cenprotSp", label: "Cenprot SP", column: "statusCenprotSp" },
] as const;

export function applyDocumentMask(value: string): string {
	const digits = unformatDocument(value);
	return digits.length <= 11 ? formatCPF(digits) : formatCNPJ(digits);
}

export function maskDocumentSensitive(value: string): string {
	const digits = unformatDocument(value);
	const formatted = applyDocumentMask(digits);
	const visibleFrom = digits.length - 2;

	let digitIndex = -1;
	return formatted.replace(/\d/g, (char) => {
		digitIndex++;
		return digitIndex >= visibleFrom ? char : "•";
	});
}

type Greeting = {
	greeting: string;
	emoji: string;
	gradient: string;
	border: string;
	textColor: string;
	subColor: string;
};

export function getGreeting(): Greeting {
	const hour = new Date().getHours();

	if (hour >= 5 && hour < 12) {
		return {
			greeting: "Bom dia",
			emoji: "☀️",
			gradient:
				"from-amber-50 to-orange-50 dark:from-amber-950/40 dark:to-orange-950/40",
			border: "border-amber-200 dark:border-amber-900/50",
			textColor: "text-amber-700 dark:text-amber-400",
			subColor: "text-amber-600/80 dark:text-amber-500/80",
		};
	}
	if (hour >= 12 && hour < 18) {
		return {
			greeting: "Boa tarde",
			emoji: "🌤️",
			gradient:
				"from-sky-50 to-cyan-50 dark:from-sky-950/40 dark:to-cyan-950/40",
			border: "border-sky-200 dark:border-sky-900/50",
			textColor: "text-sky-700 dark:text-sky-400",
			subColor: "text-sky-600/80 dark:text-sky-500/80",
		};
	}
	return {
		greeting: "Boa noite",
		emoji: "🌙",
		gradient:
			"from-emerald-50 to-emerald-50 dark:from-emerald-950/40 dark:to-emerald-950/40",
		border: "border-emerald-200 dark:border-emerald-900/50",
		textColor: "text-emerald-700 dark:text-emerald-400",
		subColor: "text-emerald-600/80 dark:text-emerald-500/80",
	};
}

export const orgaoStatusColorClass: Record<OrgaoStatus, string> = {
	aguardando_baixas:
		"text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-950/50 dark:border-amber-900/50",
	baixas_iniciadas:
		"text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-950/50 dark:border-emerald-900/50",
	baixas_completas:
		"text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-950/50 dark:border-emerald-900/50",
};
