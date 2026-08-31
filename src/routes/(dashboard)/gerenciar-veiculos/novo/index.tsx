import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { VeiculoForm } from "#/domain/veiculos/components/veiculo-form";
import { useCreateVeiculo } from "#/domain/veiculos/hooks/use-veiculos";
import type { CreateVeiculoInput } from "#/domain/veiculos/schemas/veiculo";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";

const novoVeiculoSearchSchema = z.object({
	clienteId: z.string().optional(),
});

export const Route = createFileRoute(
	"/(dashboard)/gerenciar-veiculos/novo/",
)({
	validateSearch: novoVeiculoSearchSchema,
	head: () => ({
		meta: [
			{ title: "Novo veículo — Garagem SaaS" },
			{
				name: "description",
				content: "Cadastre um novo veículo.",
			},
		],
	}),
	component: NovoVeiculoPage,
});

function NovoVeiculoPage() {
	const { clienteId } = Route.useSearch();
	const navigate = useNavigate();
	const createVeiculo = useCreateVeiculo();

	const defaultValues: CreateVeiculoInput = {
		clienteId: clienteId ?? "",
		placa: "",
		modelo: "",
		marca: "",
		ano: undefined,
		km: undefined,
	};

	return (
		<PageContainer className="max-w-3xl">
			<PageHeader
				title="Novo veículo"
				description="Cadastre placa, modelo e o cliente dono do veículo."
			/>

			<VeiculoForm
				defaultValues={defaultValues}
				submitLabel="Criar veículo"
				lockCliente={Boolean(clienteId)}
				onSubmit={async (values) => {
					const veiculo = await createVeiculo.mutateAsync(values);
					await navigate({
						to: "/gerenciar-veiculos/$veiculoId",
						params: { veiculoId: veiculo.id },
					});
				}}
			/>
		</PageContainer>
	);
}
