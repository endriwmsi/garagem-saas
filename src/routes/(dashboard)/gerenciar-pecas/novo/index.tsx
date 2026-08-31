import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PecaForm } from "#/domain/pecas/components/peca-form";
import { useCreatePeca } from "#/domain/pecas/hooks/use-pecas";
import type { CreatePecaInput } from "#/domain/pecas/schemas/peca";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";

export const Route = createFileRoute(
	"/(dashboard)/gerenciar-pecas/novo/",
)({
	head: () => ({
		meta: [
			{ title: "Nova peça — Garagem SaaS" },
			{
				name: "description",
				content: "Cadastre uma nova peça.",
			},
		],
	}),
	component: NovaPecaPage,
});

const DEFAULT_VALUES: CreatePecaInput = {
	nome: "",
	codigo: "",
	categoria: "",
	precoCustoCentavos: 0,
	margemTipo: "percentual",
	margemValor: 0,
};

function NovaPecaPage() {
	const navigate = useNavigate();
	const createPeca = useCreatePeca();

	return (
		<PageContainer className="max-w-3xl">
			<PageHeader
				title="Nova peça"
				description="Preço de custo e margem — o preço de venda é calculado automaticamente."
			/>

			<PecaForm
				defaultValues={DEFAULT_VALUES}
				submitLabel="Criar peça"
				onSubmit={async (values) => {
					const peca = await createPeca.mutateAsync(values);
					await navigate({
						to: "/gerenciar-pecas/$pecaId",
						params: { pecaId: peca.id },
					});
				}}
			/>
		</PageContainer>
	);
}
