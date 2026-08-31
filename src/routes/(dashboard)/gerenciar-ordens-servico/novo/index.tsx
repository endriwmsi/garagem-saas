import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { OrdemServicoForm } from "#/domain/ordens-servico/components/ordem-servico-form";
import { useCreateOrdemServico } from "#/domain/ordens-servico/hooks/use-ordens-servico";
import type { CreateOrdemServicoInput } from "#/domain/ordens-servico/schemas/ordem-servico";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";

export const Route = createFileRoute(
	"/(dashboard)/gerenciar-ordens-servico/novo/",
)({
	head: () => ({
		meta: [
			{ title: "Nova OS — Garagem SaaS" },
			{
				name: "description",
				content: "Registre a entrada de um veículo e monte o orçamento.",
			},
		],
	}),
	component: NovaOrdemServicoPage,
});

const DEFAULT_VALUES: CreateOrdemServicoInput = {
	clienteId: "",
	veiculoId: "",
	mecanicoResponsavelId: "",
	diagnostico: "",
	descricaoAprovacao: "",
	prazoEstimado: "",
	itensServico: [],
	itensPeca: [],
};

function NovaOrdemServicoPage() {
	const navigate = useNavigate();
	const createOrdemServico = useCreateOrdemServico();

	return (
		<PageContainer className="max-w-5xl">
			<PageHeader
				title="Nova ordem de serviço"
				description="Entrada do veículo, diagnóstico e orçamento."
			/>

			<OrdemServicoForm
				defaultValues={DEFAULT_VALUES}
				submitLabel="Criar OS"
				onSubmit={async (values) => {
					const ordemServico = await createOrdemServico.mutateAsync(values);
					await navigate({
						to: "/gerenciar-ordens-servico/$ordemServicoId",
						params: { ordemServicoId: ordemServico.id },
					});
				}}
			/>
		</PageContainer>
	);
}
