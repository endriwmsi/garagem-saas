import { CheckCircle2, Clock, Loader2 } from "lucide-react";
import {
	ORGAO_STATUS_LABEL,
	orgaoStatusColorClass,
} from "#/domain/consulta-publica/lib/consulta";
import type {
	ConsultaOrgao,
	OrgaoStatus,
} from "#/domain/consulta-publica/types/consulta";

const orgaoStatusIcon: Record<OrgaoStatus, React.ReactNode> = {
	aguardando_baixas: <Clock className="h-3 w-3" />,
	baixas_iniciadas: <Loader2 className="h-3 w-3 animate-spin" />,
	baixas_completas: <CheckCircle2 className="h-3 w-3" />,
};

export function OrgaoStatusBadge({ orgao }: { orgao: ConsultaOrgao }) {
	const rowBg =
		orgao.status === "baixas_completas"
			? "bg-emerald-50/60 border-emerald-100 dark:bg-emerald-950/20 dark:border-emerald-900/50"
			: orgao.status === "baixas_iniciadas"
				? "bg-blue-50/60 border-blue-100 dark:bg-blue-950/20 dark:border-blue-900/50"
				: "bg-slate-50/60 border-slate-100 dark:bg-slate-800/40 dark:border-slate-800";

	return (
		<div
			className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 ${rowBg}`}
		>
			<span className="text-sm font-medium text-foreground">{orgao.label}</span>
			<span
				className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${orgaoStatusColorClass[orgao.status]}`}
			>
				{orgaoStatusIcon[orgao.status]}
				{ORGAO_STATUS_LABEL[orgao.status]}
			</span>
		</div>
	);
}
