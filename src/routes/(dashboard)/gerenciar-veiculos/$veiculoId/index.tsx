import { createFileRoute } from "@tanstack/react-router";
import { VeiculoForm } from "#/domain/veiculos/components/veiculo-form";
import { VeiculoRecurringStatus } from "#/domain/veiculos/components/veiculo-recurring-status";
import { VeiculoServiceHistory } from "#/domain/veiculos/components/veiculo-service-history";
import {
	useUpdateVeiculo,
	useVeiculo,
} from "#/domain/veiculos/hooks/use-veiculos";
import type { CreateVeiculoInput } from "#/domain/veiculos/schemas/veiculo";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";

export const Route = createFileRoute(
	"/(dashboard)/gerenciar-veiculos/$veiculoId/",
)({
	head: () => ({
		meta: [
			{ title: "Editar veículo — Garagem SaaS" },
			{
				name: "description",
				content: "Edite os dados do veículo.",
			},
		],
	}),
	component: EditarVeiculoPage,
});

function EditarVeiculoPage() {
	const { veiculoId } = Route.useParams();
	const veiculoQuery = useVeiculo(veiculoId);
	const updateVeiculo = useUpdateVeiculo();

	if (veiculoQuery.isPending) {
		return (
			<PageContainer>
				<p className="text-muted-foreground">Carregando…</p>
			</PageContainer>
		);
	}

	if (!veiculoQuery.data) {
		return (
			<PageContainer>
				<p className="text-muted-foreground">Veículo não encontrado.</p>
			</PageContainer>
		);
	}

	const veiculo = veiculoQuery.data;

	const defaultValues: CreateVeiculoInput = {
		clienteId: veiculo.clienteId,
		placa: veiculo.placa,
		modelo: veiculo.modelo,
		marca: veiculo.marca ?? "",
		ano: veiculo.ano ?? undefined,
		km: veiculo.km ?? undefined,
	};

	return (
		<PageContainer className="max-w-3xl">
			<PageHeader title="Editar veículo" />

			<VeiculoForm
				defaultValues={defaultValues}
				submitLabel="Salvar alterações"
				onSubmit={async (values) => {
					await updateVeiculo.mutateAsync({ ...values, id: veiculoId });
				}}
			/>

			<div className="space-y-4">
				<VeiculoRecurringStatus veiculoId={veiculoId} />
				<VeiculoServiceHistory veiculoId={veiculoId} />
			</div>
		</PageContainer>
	);
}
