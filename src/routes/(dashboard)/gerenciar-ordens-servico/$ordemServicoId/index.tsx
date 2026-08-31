import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import {
	useEstagios,
	useOrdemServico,
	useUpdateDetalhes,
	useUpdateEstagio,
} from "#/domain/ordens-servico/hooks/use-ordens-servico";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";
import { formatCentsToBRL } from "#/shared/components/ui/currency-input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/shared/components/ui/select";
import { Separator } from "#/shared/components/ui/separator";
import { Textarea } from "#/shared/components/ui/textarea";

export const Route = createFileRoute(
	"/(dashboard)/gerenciar-ordens-servico/$ordemServicoId/",
)({
	head: () => ({
		meta: [
			{ title: "Ordem de serviço — Garagem SaaS" },
			{
				name: "description",
				content: "Detalhe da ordem de serviço.",
			},
		],
	}),
	component: OrdemServicoDetailPage,
});

function OrdemServicoDetailPage() {
	const { ordemServicoId } = Route.useParams();
	const osQuery = useOrdemServico(ordemServicoId);
	const estagiosQuery = useEstagios();
	const updateEstagio = useUpdateEstagio();
	const updateDetalhes = useUpdateDetalhes();

	const [diagnostico, setDiagnostico] = useState<string | null>(null);
	const [descricaoAprovacao, setDescricaoAprovacao] = useState<string | null>(
		null,
	);

	if (osQuery.isPending) {
		return (
			<PageContainer>
				<p className="text-muted-foreground">Carregando…</p>
			</PageContainer>
		);
	}

	if (!osQuery.data) {
		return (
			<PageContainer>
				<p className="text-muted-foreground">
					Ordem de serviço não encontrada.
				</p>
			</PageContainer>
		);
	}

	const { ordemServico, itensServico, itensPeca, eventos } = osQuery.data;

	async function handleSalvarDetalhes() {
		try {
			await updateDetalhes.mutateAsync({
				id: ordemServicoId,
				mecanicoResponsavelId: ordemServico.mecanicoResponsavelId ?? undefined,
				diagnostico: diagnostico ?? ordemServico.diagnostico ?? undefined,
				descricaoAprovacao:
					descricaoAprovacao ?? ordemServico.descricaoAprovacao ?? undefined,
			});
			toast.success("Detalhes atualizados.");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao atualizar.",
			);
		}
	}

	return (
		<PageContainer className="max-w-4xl">
			<PageHeader
				title={`OS — ${ordemServico.veiculoPlaca}`}
				description={`${ordemServico.clienteNome} · ${ordemServico.veiculoModelo}`}
				actions={
					<div className="flex items-center gap-2">
						<Select
							value={ordemServico.estagioId}
							onValueChange={async (estagioId) => {
								try {
									await updateEstagio.mutateAsync({
										id: ordemServicoId,
										estagioId,
									});
									toast.success("Estágio atualizado.");
								} catch (error) {
									toast.error(
										error instanceof Error
											? error.message
											: "Falha ao mudar o estágio.",
									);
								}
							}}
						>
							<SelectTrigger className="w-52">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{estagiosQuery.data?.map((estagio) => (
									<SelectItem key={estagio.id} value={estagio.id}>
										{estagio.nome}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<Button asChild variant="outline">
							<Link
								to="/gerenciar-ordens-servico/$ordemServicoId/imprimir"
								params={{ ordemServicoId }}
								target="_blank"
							>
								Imprimir / PDF
							</Link>
						</Button>
					</div>
				}
			/>

			<Card>
				<CardHeader>
					<CardTitle className="text-base">Diagnóstico e aprovação</CardTitle>
				</CardHeader>
				<CardContent className="space-y-4">
					<div className="space-y-1">
						<span className="text-sm font-medium">
							Diagnóstico (uso interno)
						</span>
						<Textarea
							className="min-h-20"
							defaultValue={ordemServico.diagnostico ?? ""}
							onChange={(event) => setDiagnostico(event.target.value)}
						/>
					</div>
					<div className="space-y-1">
						<span className="text-sm font-medium">
							Descrição de pré-aprovação (pro cliente)
						</span>
						<Textarea
							className="min-h-20"
							defaultValue={ordemServico.descricaoAprovacao ?? ""}
							onChange={(event) => setDescricaoAprovacao(event.target.value)}
						/>
					</div>
					<div className="flex justify-end">
						<Button
							size="sm"
							disabled={updateDetalhes.isPending}
							onClick={handleSalvarDetalhes}
						>
							Salvar
						</Button>
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle className="text-base">Itens do orçamento</CardTitle>
				</CardHeader>
				<CardContent className="space-y-3">
					{itensServico.map((item) => (
						<div
							key={item.id}
							className="flex items-center justify-between text-sm"
						>
							<span>
								{item.descricao}
								{item.minutosTrabalhados && (
									<span className="ml-1.5 text-xs text-muted-foreground">
										(
										{(item.minutosTrabalhados / 60).toLocaleString("pt-BR", {
											maximumFractionDigits: 2,
										})}
										h)
									</span>
								)}
							</span>
							<span className="font-medium">
								{formatCentsToBRL(item.precoCentavos)}
							</span>
						</div>
					))}
					{itensPeca.map((item) => (
						<div
							key={item.id}
							className="flex items-center justify-between text-sm"
						>
							<span>
								{item.descricao} × {item.quantidade}
							</span>
							<span className="font-medium">
								{formatCentsToBRL(item.precoUnitarioCentavos * item.quantidade)}
							</span>
						</div>
					))}
					<Separator />
					<div className="flex items-center justify-between">
						<span className="text-sm text-muted-foreground">Valor total</span>
						<Badge variant="outline" className="text-base">
							{formatCentsToBRL(ordemServico.valorTotalCentavos)}
						</Badge>
					</div>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle className="text-base">Linha do tempo</CardTitle>
				</CardHeader>
				<CardContent className="space-y-2">
					{eventos.map((evento) => (
						<div
							key={evento.id}
							className="flex items-center justify-between text-sm"
						>
							<span>{evento.descricao}</span>
							<span className="text-xs text-muted-foreground">
								{evento.createdAt.toLocaleString("pt-BR")}
							</span>
						</div>
					))}
				</CardContent>
			</Card>
		</PageContainer>
	);
}
