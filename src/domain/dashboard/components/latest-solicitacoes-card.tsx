import { IconReceipt } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { getCompactEnvioColumns } from "#/domain/solicitacoes/components/envio-columns";
import type { useLatestEnvios } from "#/domain/solicitacoes/hooks/use-envios";
import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";
import { DataTable } from "#/shared/components/ui/data-table";

const columns = getCompactEnvioColumns();

type LatestSolicitacoesCardProps = {
	envios: ReturnType<typeof useLatestEnvios>["data"];
	className?: string;
};

export function LatestSolicitacoesCard({
	envios,
	className,
}: LatestSolicitacoesCardProps) {
	return (
		<Card className={className}>
			<CardHeader>
				<CardTitle className="flex items-center gap-2 text-sm font-medium">
					<IconReceipt className="h-4 w-4 text-chart-2" />
					Últimas solicitações
				</CardTitle>
			</CardHeader>
			<CardContent>
				{!envios || envios.length === 0 ? (
					<div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-10 text-center">
						<div className="flex size-12 items-center justify-center rounded-full bg-muted">
							<IconReceipt className="size-6 text-muted-foreground" />
						</div>
						<div className="space-y-1">
							<p className="font-medium text-sm">Nenhuma solicitação ainda</p>
							<p className="text-muted-foreground text-xs">
								Suas solicitações de serviço vão aparecer aqui.
							</p>
						</div>
					</div>
				) : (
					<DataTable
						columns={columns}
						data={envios}
						getRowId={(row) => row.id}
					/>
				)}
			</CardContent>
			<CardFooter>
				<Link
					className="underline hover:text-primary transition-colors"
					to="/solicitacoes"
					search={{
						search: "",
						status: "all",
						paymentStatus: "all",
						serviceId: "all",
						page: 1,
						pageSize: 20,
					}}
				>
					Ver todas as solicitações
				</Link>
			</CardFooter>
		</Card>
	);
}
