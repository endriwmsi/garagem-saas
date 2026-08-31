import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { ServiceForm } from "#/domain/servicos/components/service-form";
import {
	useService,
	useToggleServiceActive,
	useUpdateService,
} from "#/domain/servicos/hooks/use-services";
import type { CreateServiceInput } from "#/domain/servicos/schemas/service";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";

export const Route = createFileRoute(
	"/(dashboard)/gerenciar-servicos/$serviceId/",
)({
	head: () => ({
		meta: [
			{ title: "Editar serviço — Garagem SaaS" },
			{
				name: "description",
				content: "Edite os campos e configurações do serviço.",
			},
		],
	}),
	component: EditarServicoPage,
});

function EditarServicoPage() {
	const { serviceId } = Route.useParams();
	const serviceQuery = useService(serviceId);
	const updateService = useUpdateService();
	const toggleServiceActive = useToggleServiceActive();

	if (serviceQuery.isPending) {
		return (
			<PageContainer>
				<p className="text-muted-foreground">Carregando…</p>
			</PageContainer>
		);
	}

	if (!serviceQuery.data) {
		return (
			<PageContainer>
				<p className="text-muted-foreground">Serviço não encontrado.</p>
			</PageContainer>
		);
	}

	const service = serviceQuery.data;

	const defaultValues: CreateServiceInput = {
		title: service.title,
		slug: service.slug,
		description: service.description ?? "",
		category: service.category ?? "",
		basePriceInCents: service.basePriceInCents,
		estimatedMinutes: service.estimatedMinutes ?? undefined,
		isRecorrente: service.isRecorrente,
		intervaloDiasRecomendado: service.intervaloDiasRecomendado ?? undefined,
	};

	return (
		<PageContainer className="max-w-5xl">
			<PageHeader
				title="Editar serviço"
				actions={
					<div className="flex items-center gap-2">
						<Badge variant={service.isActive ? "outline" : "secondary"}>
							{service.isActive ? "Ativo" : "Inativo"}
						</Badge>
						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={toggleServiceActive.isPending}
							onClick={async () => {
								try {
									await toggleServiceActive.mutateAsync({
										id: serviceId,
										isActive: !service.isActive,
									});
									toast.success(
										service.isActive
											? "Serviço desativado."
											: "Serviço ativado.",
									);
								} catch (error) {
									console.error(error);
									toast.error(
										error instanceof Error
											? error.message
											: "Falha ao alterar o status do serviço.",
									);
								}
							}}
						>
							{service.isActive ? "Desativar" : "Ativar"}
						</Button>
					</div>
				}
			/>

			<ServiceForm
				defaultValues={defaultValues}
				submitLabel="Salvar alterações"
				onSubmit={async (values) => {
					await updateService.mutateAsync({ ...values, id: serviceId });
				}}
			/>
		</PageContainer>
	);
}
