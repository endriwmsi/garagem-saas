import { IconListCheck } from "@tabler/icons-react";
import { OrgaoStatusLegend } from "#/domain/acoes/components/orgao-status-legend";
import {
	ORGAO_STATUS_BADGE_CLASSES,
	type OrgaoStatus,
} from "#/domain/acoes/lib/acao-badges";
import { Badge } from "#/shared/components/ui/badge";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";
import { cn } from "#/shared/lib/utils";

type AcaoRow = {
	id: string;
	nome: string;
	statusSpc: OrgaoStatus;
	statusBoaVista: OrgaoStatus;
	statusSerasa: OrgaoStatus;
	statusCenprotNacional: OrgaoStatus;
	statusCenprotSp: OrgaoStatus;
	updatedAt: Date | string;
};

const ORGAO_LABELS: { key: keyof AcaoRow; label: string }[] = [
	{ key: "statusSpc", label: "SPC" },
	{ key: "statusBoaVista", label: "Boa Vista" },
	{ key: "statusSerasa", label: "Serasa" },
	{ key: "statusCenprotNacional", label: "Cenprot Nac." },
	{ key: "statusCenprotSp", label: "Cenprot SP" },
];

type LatestAcoesCardProps = {
	acoes: AcaoRow[];
	className?: string;
};

export function LatestAcoesCard({ acoes, className }: LatestAcoesCardProps) {
	return (
		<Card className={cn("bg-linear-to-br from-primary/12 to-card", className)}>
			<CardHeader className="space-y-2">
				<CardTitle className="flex items-center gap-2 text-sm font-medium">
					<IconListCheck className="h-4 w-4 text-chart-2" />
					Últimas ações
				</CardTitle>
				<OrgaoStatusLegend />
			</CardHeader>
			<CardContent className="space-y-3">
				{acoes.length === 0 ? (
					<p className="text-sm text-muted-foreground">
						Nenhuma ação cadastrada.
					</p>
				) : (
					acoes.map((acao) => (
						<div
							key={acao.id}
							className="space-y-2 rounded-lg border border-border/60 bg-muted/30 p-3"
						>
							<span className="text-sm font-medium">{acao.nome}</span>
							<div className="flex flex-wrap gap-1.5">
								{ORGAO_LABELS.map(({ key, label }) => {
									const status = acao[key] as OrgaoStatus;
									return (
										<Badge
											key={key}
											className={ORGAO_STATUS_BADGE_CLASSES[status]}
										>
											{label}
										</Badge>
									);
								})}
							</div>
						</div>
					))
				)}
			</CardContent>
		</Card>
	);
}
