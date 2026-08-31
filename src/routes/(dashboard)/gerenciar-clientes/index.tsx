import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getClienteColumns } from "#/domain/clientes/components/cliente-columns";
import {
	useClientes,
	useDeleteCliente,
} from "#/domain/clientes/hooks/use-clientes";
import { listClientesSearchSchema } from "#/domain/clientes/schemas/cliente";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Button } from "#/shared/components/ui/button";
import { DataTable } from "#/shared/components/ui/data-table";
import { Input } from "#/shared/components/ui/input";
import { useDebouncedValue } from "#/shared/hooks/use-debounce";

export const Route = createFileRoute(
	"/(dashboard)/gerenciar-clientes/",
)({
	validateSearch: listClientesSearchSchema,
	head: () => ({
		meta: [
			{ title: "Clientes — Garagem SaaS" },
			{
				name: "description",
				content: "Clientes cadastrados na oficina.",
			},
		],
	}),
	component: GerenciarClientesPage,
});

function GerenciarClientesPage() {
	const search = Route.useSearch();
	const navigate = Route.useNavigate();
	const [searchInput, setSearchInput] = useState(search.search);
	const debouncedSearch = useDebouncedValue(searchInput, 400);

	// Dispara a busca sozinha ao parar de digitar — só navega quando o valor
	// debounced realmente diverge do que já está na URL, pra não entrar em loop.
	useEffect(() => {
		if (debouncedSearch === search.search) return;
		navigate({ search: (prev) => ({ ...prev, search: debouncedSearch }) });
	}, [debouncedSearch, search.search, navigate]);

	const clientesQuery = useClientes(search);
	const deleteCliente = useDeleteCliente();

	async function handleDelete(id: string) {
		try {
			await deleteCliente.mutateAsync(id);
			toast.success("Cliente excluído.");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Falha ao excluir.");
		}
	}

	const columns = getClienteColumns(handleDelete);

	return (
		<PageContainer>
			<PageHeader
				title="Clientes"
				description="Clientes cadastrados na oficina."
				actions={
					<Button asChild>
						<Link to="/gerenciar-clientes/novo">Novo cliente</Link>
					</Button>
				}
			/>

			<Input
				placeholder="Buscar por nome, telefone ou documento..."
				value={searchInput}
				onChange={(event) => setSearchInput(event.target.value)}
				className="max-w-sm"
			/>

			<DataTable
				columns={columns}
				data={clientesQuery.data ?? []}
				emptyMessage="Nenhum cliente cadastrado."
			/>
		</PageContainer>
	);
}
