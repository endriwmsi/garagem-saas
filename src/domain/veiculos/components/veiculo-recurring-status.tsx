import { RefreshCw } from "lucide-react";
import { useVeiculoRecurringStatus } from "#/domain/veiculos/hooks/use-veiculos";
import { Badge } from "#/shared/components/ui/badge";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";

const STATUS_BADGE_CLASSES = {
	vencido:
		"bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400 rounded-sm border border-red-200 dark:border-red-500/40",
	emDia:
		"bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400 rounded-sm border border-emerald-200 dark:border-emerald-500/40",
} as const;

export function VeiculoRecurringStatus({ veiculoId }: { veiculoId: string }) {
	const { data: statuses, isPending } = useVeiculoRecurringStatus(veiculoId);

	if (isPending || !statuses || statuses.length === 0) {
		return null;
	}

	return (
		<Card>
			<CardHeader>
				<CardTitle className="flex items-center gap-2">
					<RefreshCw className="size-4" />
					Manutenções recorrentes
				</CardTitle>
			</CardHeader>
			<CardContent className="space-y-2">
				{statuses.map((status) => (
					<div
						key={status.servicoId}
						className="flex items-center justify-between rounded-md border p-3"
					>
						<div>
							<p className="font-medium">{status.servicoTitle}</p>
							<p className="text-xs text-muted-foreground">
								Última execução há {status.diasDesdeUltimaExecucao} dias
								(recomendado: a cada {status.intervaloDiasRecomendado} dias)
							</p>
						</div>
						<Badge
							className={
								status.vencido
									? STATUS_BADGE_CLASSES.vencido
									: STATUS_BADGE_CLASSES.emDia
							}
						>
							{status.vencido ? "Vencido" : "Em dia"}
						</Badge>
					</div>
				))}
			</CardContent>
		</Card>
	);
}
