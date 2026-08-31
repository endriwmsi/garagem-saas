import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ServiceForm } from "#/domain/servicos/components/service-form";
import { useCreateService } from "#/domain/servicos/hooks/use-services";
import type { CreateServiceInput } from "#/domain/servicos/schemas/service";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";

export const Route = createFileRoute("/(dashboard)/gerenciar-servicos/novo/")({
	head: () => ({
		meta: [
			{ title: "Novo serviço — Garagem SaaS" },
			{
				name: "description",
				content: "Crie um novo serviço no catálogo.",
			},
		],
	}),
	component: NovoServicoPage,
});

const DEFAULT_VALUES: CreateServiceInput = {
	title: "",
	slug: "",
	description: "",
	category: "",
	basePriceInCents: 0,
	estimatedMinutes: undefined,
	isRecorrente: false,
	intervaloDiasRecomendado: undefined,
};

function NovoServicoPage() {
	const navigate = useNavigate();
	const createService = useCreateService();

	return (
		<PageContainer className="max-w-5xl">
			<PageHeader
				title="Novo serviço"
				description="Configure o catálogo: nome, categoria, preço e tempo estimado."
			/>

			<ServiceForm
				defaultValues={DEFAULT_VALUES}
				submitLabel="Criar serviço"
				onSubmit={async (values) => {
					const service = await createService.mutateAsync(values);
					await navigate({
						to: "/gerenciar-servicos/$serviceId",
						params: { serviceId: service.id },
					});
				}}
			/>
		</PageContainer>
	);
}
