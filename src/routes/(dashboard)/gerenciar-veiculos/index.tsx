import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getVeiculoColumns } from "#/domain/veiculos/components/veiculo-columns";
import {
	useDeleteVeiculo,
	useVeiculos,
} from "#/domain/veiculos/hooks/use-veiculos";
import { listVeiculosSearchSchema } from "#/domain/veiculos/schemas/veiculo";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Button } from "#/shared/components/ui/button";
import { DataTable } from "#/shared/components/ui/data-table";
import { Input } from "#/shared/components/ui/input";
import { useDebouncedValue } from "#/shared/hooks/use-debounce";

export const Route = createFileRoute(
	"/(dashboard)/gerenciar-veiculos/",
)({
	validateSearch: listVeiculosSearchSchema,
	head: () => ({
		meta: [
			{ title: "Veículos — Garagem SaaS" },
			{
				name: "description",
				content: "Veículos cadastrados na oficina.",
			},
		],
	}),
	component: GerenciarVeiculosPage,
});

function GerenciarVeiculosPage() {
	const search = Route.useSearch();
	const navigate = Route.useNavigate();
	const [searchInput, setSearchInput] = useState(search.search);
	const debouncedSearch = useDebouncedValue(searchInput, 400);

	useEffect(() => {
		if (debouncedSearch === search.search) return;
		navigate({ search: (prev) => ({ ...prev, search: debouncedSearch }) });
	}, [debouncedSearch, search.search, navigate]);

	const veiculosQuery = useVeiculos(search);
	const deleteVeiculo = useDeleteVeiculo();

	async function handleDelete(id: string) {
		try {
			await deleteVeiculo.mutateAsync(id);
			toast.success("Veículo excluído.");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Falha ao excluir.");
		}
	}

	const columns = getVeiculoColumns(handleDelete);

	return (
		<PageContainer>
			<PageHeader
				title="Veículos"
				description="Veículos cadastrados na oficina."
				actions={
					<Button asChild>
						<Link to="/gerenciar-veiculos/novo">Novo veículo</Link>
					</Button>
				}
			/>

			<Input
				placeholder="Buscar por placa, modelo ou cliente..."
				value={searchInput}
				onChange={(event) => setSearchInput(event.target.value)}
				className="max-w-sm"
			/>

			<DataTable
				columns={columns}
				data={veiculosQuery.data ?? []}
				emptyMessage="Nenhum veículo cadastrado."
			/>
		</PageContainer>
	);
}
