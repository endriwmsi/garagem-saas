import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { getServiceColumns } from "#/domain/servicos/components/service-columns";
import { SortableServiceTable } from "#/domain/servicos/components/sortable-service-table";
import {
	useDeleteService,
	useReorderServices,
	useServices,
} from "#/domain/servicos/hooks/use-services";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Button } from "#/shared/components/ui/button";

export const Route = createFileRoute(
	"/(dashboard)/gerenciar-servicos/",
)({
	head: () => ({
		meta: [
			{ title: "Serviços — Garagem SaaS" },
			{
				name: "description",
				content: "Catálogo de serviços da oficina.",
			},
		],
	}),
	component: GerenciarServicosPage,
});

function GerenciarServicosPage() {
	const servicesQuery = useServices();
	const reorderServices = useReorderServices();
	const deleteService = useDeleteService();

	async function handleDelete(id: string) {
		try {
			await deleteService.mutateAsync(id);
			toast.success("Serviço excluído.");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Falha ao excluir.");
		}
	}

	const columns = getServiceColumns(handleDelete);

	return (
		<PageContainer>
			<PageHeader
				title="Serviços"
				description="Catálogo de serviços da oficina."
				actions={
					<Button asChild>
						<Link to="/gerenciar-servicos/novo">Novo serviço</Link>
					</Button>
				}
			/>

			<SortableServiceTable
				columns={columns}
				data={servicesQuery.data ?? []}
				emptyMessage="Nenhum serviço cadastrado."
				onReorder={(items) => {
					reorderServices.mutate(
						items.map((item, index) => ({ id: item.id, order: index })),
					);
				}}
			/>
		</PageContainer>
	);
}
