import { History } from "lucide-react";
import { useOrdensServico } from "#/domain/ordens-servico/hooks/use-ordens-servico";
import { Badge } from "#/shared/components/ui/badge";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";
import { formatCentsToBRL } from "#/shared/components/ui/currency-input";

export function VeiculoServiceHistory({ veiculoId }: { veiculoId: string }) {
	const { data: ordens, isPending } = useOrdensServico({
		search: "",
		veiculoId,
	});

	return (
		<Card>
			<CardHeader>
				<CardTitle className="flex items-center gap-2">
					<History className="size-4" />
					Histórico de ordens de serviço
				</CardTitle>
			</CardHeader>
			<CardContent className="space-y-2">
				{isPending && (
					<p className="text-sm text-muted-foreground">Carregando…</p>
				)}
				{!isPending && ordens?.length === 0 && (
					<p className="text-sm text-muted-foreground">
						Nenhuma ordem de serviço registrada pra esse veículo ainda.
					</p>
				)}
				{ordens?.map((ordem) => (
					<div
						key={ordem.id}
						className="flex items-center justify-between rounded-md border p-3"
					>
						<div>
							<p className="text-sm font-medium">
								{ordem.createdAt.toLocaleDateString("pt-BR")}
							</p>
							<div className="mt-1 flex flex-wrap gap-1">
								{ordem.tags.map((tag) => (
									<Badge key={tag} variant="outline">
										{tag}
									</Badge>
								))}
							</div>
						</div>
						<div className="flex items-center gap-3">
							<span
								className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium"
								style={{
									borderColor: ordem.estagioCor,
									color: ordem.estagioCor,
								}}
							>
								<span
									className="size-1.5 rounded-full"
									style={{ backgroundColor: ordem.estagioCor }}
								/>
								{ordem.estagioNome}
							</span>
							<span className="text-sm font-medium">
								{formatCentsToBRL(ordem.valorTotalCentavos)}
							</span>
						</div>
					</div>
				))}
			</CardContent>
		</Card>
	);
}
