import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
	Calendar,
	CheckCircle2,
	Clock,
	Loader2,
	Phone,
	User,
	XCircle,
} from "lucide-react";
import type {
	ConsultaResultItem,
	CustomerStatus,
} from "#/domain/consulta-publica/types/consulta";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";
import { STATUS_LABEL } from "../lib/consulta";
import { OrgaoStatusBadge } from "./orgao-status-badge";

export const itemStatusConfig: Record<
	CustomerStatus,
	{ label: string; badgeClass: string; icon: React.ReactNode }
> = {
	aguardando: {
		label: STATUS_LABEL.aguardando,
		badgeClass:
			"border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-400",
		icon: <Clock className="h-3 w-3" />,
	},
	em_analise: {
		label: STATUS_LABEL.em_analise,
		badgeClass:
			"border-violet-200 bg-violet-100 text-violet-700 dark:border-violet-900/50 dark:bg-violet-950/50 dark:text-violet-400",
		icon: <Loader2 className="h-3 w-3" />,
	},
	aprovado: {
		label: STATUS_LABEL.aprovado,
		badgeClass:
			"border-emerald-200 bg-emerald-100 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/50 dark:text-emerald-400",
		icon: <CheckCircle2 className="h-3 w-3" />,
	},
	reprovado: {
		label: STATUS_LABEL.reprovado,
		badgeClass:
			"border-red-200 bg-red-100 text-red-700 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-400",
		icon: <XCircle className="h-3 w-3" />,
	},
	baixas_iniciadas: {
		label: STATUS_LABEL.baixas_iniciadas,
		badgeClass:
			"border-blue-200 bg-blue-100 text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/50 dark:text-blue-400",
		icon: <Loader2 className="h-3 w-3" />,
	},
	baixas_completas: {
		label: STATUS_LABEL.baixas_completas,
		badgeClass:
			"border-emerald-200 bg-emerald-100 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/50 dark:text-emerald-400",
		icon: <CheckCircle2 className="h-3 w-3" />,
	},
	baixas_negadas: {
		label: STATUS_LABEL.baixas_negadas,
		badgeClass:
			"border-red-200 bg-red-100 text-red-700 dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-400",
		icon: <XCircle className="h-3 w-3" />,
	},
	entrar_em_contato: {
		label: STATUS_LABEL.entrar_em_contato,
		badgeClass:
			"border-blue-200 bg-blue-100 text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/50 dark:text-blue-400",
		icon: <Phone className="h-3 w-3" />,
	},
};

export function ResultCard({ item }: { item: ConsultaResultItem }) {
	const itemCfg = itemStatusConfig[item.status];
	const title = item.acao?.nome ?? item.serviceTitle;

	const baixasCompletas =
		item.acao?.orgaos.filter((o) => o.status === "baixas_completas").length ??
		0;
	const totalOrgaos = item.acao?.orgaos.length ?? 0;
	const percentage =
		totalOrgaos > 0 ? Math.round((baixasCompletas / totalOrgaos) * 100) : 0;

	const borderAccent = !item.acao
		? "border-l-slate-300 dark:border-l-slate-600"
		: percentage === 100
			? "border-l-emerald-500"
			: percentage > 0
				? "border-l-blue-500"
				: "border-l-slate-300 dark:border-l-slate-600";

	const progressColor =
		percentage === 100
			? "bg-linear-to-r from-emerald-500 to-green-500"
			: percentage > 0
				? "bg-linear-to-r from-blue-500 to-cyan-500"
				: "bg-linear-to-r from-slate-300 to-slate-400 dark:from-slate-600 dark:to-slate-700";

	const progressTrack =
		percentage === 100
			? "bg-emerald-100/60 dark:bg-emerald-950/40"
			: percentage > 0
				? "bg-blue-100/60 dark:bg-blue-950/40"
				: "bg-slate-100/60 dark:bg-slate-800/60";

	const bgGradient = !item.acao
		? "from-slate-50/40 to-slate-50/40 dark:from-slate-900/40 dark:to-slate-900/40"
		: percentage === 100
			? "from-emerald-50/40 to-green-50/40 dark:from-emerald-950/10 dark:to-green-950/10"
			: percentage > 0
				? "from-blue-50/40 to-cyan-50/40 dark:from-blue-950/10 dark:to-cyan-950/10"
				: "from-slate-50/40 to-slate-50/40 dark:from-slate-900/40 dark:to-slate-900/40";

	const formattedDate = format(item.enviadoEm, "d 'de' MMMM 'de' yyyy", {
		locale: ptBR,
	});

	return (
		<Card
			className={`overflow-hidden border border-l-4 bg-linear-to-br to-white dark:to-slate-900 shadow-md transition-all duration-300 hover:shadow-lg hover:scale-[1.02] dark:border-slate-800 ${borderAccent} ${bgGradient}`}
		>
			<CardHeader className="pt-5 pb-4">
				<div className="flex flex-col gap-3.5 sm:flex-row sm:items-start sm:justify-between">
					<div className="min-w-0 flex-1 space-y-1.5">
						<CardTitle className="text-base leading-snug font-semibold text-slate-900 sm:text-lg dark:text-slate-100">
							{title}
						</CardTitle>
						<div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
							<Calendar className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
							<span>Enviado em {formattedDate}</span>
						</div>
						<div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
							<User className="h-3.5 w-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
							<span>Solicitante: {item.parceiroNome}</span>
						</div>
					</div>
					<div
						className={`inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold ${itemCfg.badgeClass}`}
					>
						{itemCfg.icon}
						{itemCfg.label}
					</div>
				</div>
			</CardHeader>

			{item.acao && (
				<CardContent className="space-y-5 pb-5">
					<div className="space-y-2.5">
						<div className="flex items-center justify-between">
							<span className="text-xs font-medium text-slate-700 dark:text-slate-300">
								Progresso das baixas
							</span>
							<span className="text-xs font-bold tabular-nums text-slate-900 dark:text-slate-100">
								{baixasCompletas}
								<span className="font-normal text-slate-600 dark:text-slate-400">
									/{totalOrgaos}
								</span>
								<span className="ml-2 font-normal text-slate-600 dark:text-slate-400">
									({percentage}%)
								</span>
							</span>
						</div>
						<div
							className={`relative h-2.5 w-full overflow-hidden rounded-full ${progressTrack}`}
						>
							<div
								className={`h-full rounded-full shadow-sm transition-all duration-700 ease-out ${progressColor}`}
								style={{ width: `${percentage}%` }}
							/>
						</div>
					</div>

					<div className="border-t border-slate-200/60 dark:border-slate-800/60" />

					<div className="grid gap-2.5 sm:grid-cols-2">
						{item.acao.orgaos.map((orgao) => (
							<OrgaoStatusBadge key={orgao.field} orgao={orgao} />
						))}
					</div>
				</CardContent>
			)}
		</Card>
	);
}
