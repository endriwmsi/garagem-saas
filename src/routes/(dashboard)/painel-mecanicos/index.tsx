import { createFileRoute } from "@tanstack/react-router";
import { AvancarEtapaDialog } from "#/domain/ordens-servico/components/avancar-etapa-dialog";
import { usePainelMecanicos } from "#/domain/ordens-servico/hooks/use-ordens-servico";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Badge } from "#/shared/components/ui/badge";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";

export const Route = createFileRoute("/(dashboard)/painel-mecanicos/")({
	head: () => ({
		meta: [
			{ title: "Painel de Mecânicos — Garagem SaaS" },
			{
				name: "description",
				content: "O que cada mecânico está fazendo agora.",
			},
		],
	}),
	component: PainelMecanicosPage,
});

function tempoDesde(data: Date) {
	const minutos = Math.floor((Date.now() - data.getTime()) / 60000);
	if (minutos < 60) return `há ${minutos}min`;
	const horas = Math.floor(minutos / 60);
	if (horas < 24) return `há ${horas}h`;
	return `há ${Math.floor(horas / 24)}d`;
}

function PainelMecanicosPage() {
	const painelQuery = usePainelMecanicos();

	return (
		<PageContainer>
			<PageHeader
				title="Painel de Mecânicos"
				description="O que cada mecânico está fazendo agora."
			/>

			<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
				{painelQuery.data?.mecanicos.map((mecanico) => (
					<Card key={mecanico.funcionarioId}>
						<CardHeader>
							<CardTitle className="flex items-center justify-between">
								{mecanico.nome}
								<Badge
									variant={mecanico.ordens.length === 0 ? "outline" : "default"}
								>
									{mecanico.ordens.length === 0
										? "Livre"
										: `${mecanico.ordens.length} em andamento`}
								</Badge>
							</CardTitle>
						</CardHeader>
						<CardContent className="space-y-3">
							{mecanico.ordens.length === 0 && (
								<p className="text-sm text-muted-foreground">
									Nenhuma OS em aberto.
								</p>
							)}
							{mecanico.ordens.map((os) => (
								<div
									key={os.id}
									className="space-y-2 rounded-md border p-3 text-sm"
								>
									<div className="flex items-center justify-between">
										<span className="font-medium">{os.clienteNome}</span>
										<span className="text-muted-foreground">
											{os.veiculoPlaca} — {os.veiculoModelo}
										</span>
									</div>
									<div className="flex items-center gap-2">
										{os.estagioAtual && (
											<Badge
												style={{
													backgroundColor: os.estagioAtual.cor,
													color: "white",
												}}
											>
												{os.estagioAtual.nome}
											</Badge>
										)}
										<span className="text-xs text-muted-foreground">
											{tempoDesde(os.estagioAlteradoEm)}
										</span>
									</div>
									{os.proximoEstagio && (
										<AvancarEtapaDialog
											ordemServicoId={os.id}
											funcionarioId={mecanico.funcionarioId}
											proximoEstagioNome={os.proximoEstagio.nome}
										/>
									)}
								</div>
							))}
						</CardContent>
					</Card>
				))}

				{painelQuery.data?.mecanicos.length === 0 && (
					<p className="text-muted-foreground">
						Nenhum funcionário com a role "Mecânico" cadastrado.
					</p>
				)}
			</div>
		</PageContainer>
	);
}
