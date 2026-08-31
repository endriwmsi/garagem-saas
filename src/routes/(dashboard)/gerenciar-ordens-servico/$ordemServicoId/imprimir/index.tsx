import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { useOrdemServico } from "#/domain/ordens-servico/hooks/use-ordens-servico";
import { formatCentsToBRL } from "#/shared/components/ui/currency-input";

export const Route = createFileRoute(
	"/(dashboard)/gerenciar-ordens-servico/$ordemServicoId/imprimir/",
)({
	head: () => ({
		meta: [{ title: "Imprimir OS — Garagem SaaS" }],
	}),
	component: ImprimirOrdemServicoPage,
});

// Página dedicada de impressão — sem chrome do dashboard (escondido via
// `print:hidden` no layout pai), `window.print()` deixa o navegador oferecer
// "Salvar como PDF" nativamente, sem precisar de lib de geração de PDF no
// Worker (evita a mesma pegadinha de runtime já documentada pra
// crypto/webpush no CLAUDE.md).
function ImprimirOrdemServicoPage() {
	const { ordemServicoId } = Route.useParams();
	const osQuery = useOrdemServico(ordemServicoId);

	useEffect(() => {
		if (osQuery.data) {
			const id = setTimeout(() => window.print(), 300);
			return () => clearTimeout(id);
		}
	}, [osQuery.data]);

	if (!osQuery.data) {
		return <p className="p-8 text-muted-foreground">Carregando…</p>;
	}

	const { ordemServico, itensServico, itensPeca } = osQuery.data;

	return (
		<div className="mx-auto max-w-2xl space-y-6 p-8 print:p-0">
			<div className="flex items-center justify-between border-b pb-4">
				<div>
					<h1 className="text-xl font-semibold">Ordem de Serviço</h1>
					<p className="text-sm text-muted-foreground">
						{ordemServico.createdAt.toLocaleDateString("pt-BR")}
					</p>
				</div>
				<span className="text-sm font-medium">{ordemServico.estagioNome}</span>
			</div>

			<div className="grid grid-cols-2 gap-4 text-sm">
				<div>
					<p className="font-medium">Cliente</p>
					<p>{ordemServico.clienteNome}</p>
				</div>
				<div>
					<p className="font-medium">Veículo</p>
					<p>
						{ordemServico.veiculoPlaca} — {ordemServico.veiculoModelo}
					</p>
				</div>
				{ordemServico.mecanicoNome && (
					<div>
						<p className="font-medium">Mecânico responsável</p>
						<p>{ordemServico.mecanicoNome}</p>
					</div>
				)}
				{ordemServico.prazoEstimado && (
					<div>
						<p className="font-medium">Prazo estimado</p>
						<p>{ordemServico.prazoEstimado.toLocaleDateString("pt-BR")}</p>
					</div>
				)}
			</div>

			{ordemServico.descricaoAprovacao && (
				<div className="space-y-1 text-sm">
					<p className="font-medium">Resumo do problema e serviço</p>
					<p className="whitespace-pre-wrap text-muted-foreground">
						{ordemServico.descricaoAprovacao}
					</p>
				</div>
			)}

			<div className="space-y-2 text-sm">
				<p className="font-medium">Itens</p>
				<table className="w-full border-collapse text-sm">
					<thead>
						<tr className="border-b text-left">
							<th className="py-1">Descrição</th>
							<th className="py-1 text-center">Qtd.</th>
							<th className="py-1 text-right">Valor</th>
						</tr>
					</thead>
					<tbody>
						{itensServico.map((item) => (
							<tr key={item.id} className="border-b">
								<td className="py-1">{item.descricao}</td>
								<td className="py-1 text-center">
									{item.minutosTrabalhados
										? `${(item.minutosTrabalhados / 60).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}h`
										: 1}
								</td>
								<td className="py-1 text-right">
									{formatCentsToBRL(item.precoCentavos)}
								</td>
							</tr>
						))}
						{itensPeca.map((item) => (
							<tr key={item.id} className="border-b">
								<td className="py-1">{item.descricao}</td>
								<td className="py-1 text-center">{item.quantidade}</td>
								<td className="py-1 text-right">
									{formatCentsToBRL(
										item.precoUnitarioCentavos * item.quantidade,
									)}
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>

			<div className="flex items-center justify-between border-t pt-3 text-base font-semibold">
				<span>Total</span>
				<span>{formatCentsToBRL(ordemServico.valorTotalCentavos)}</span>
			</div>
		</div>
	);
}
