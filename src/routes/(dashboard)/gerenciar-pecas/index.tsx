import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getPecaColumns } from "#/domain/pecas/components/peca-columns";
import { useDeletePeca, usePecas } from "#/domain/pecas/hooks/use-pecas";
import { listPecasSearchSchema } from "#/domain/pecas/schemas/peca";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Button } from "#/shared/components/ui/button";
import { DataTable } from "#/shared/components/ui/data-table";
import { Input } from "#/shared/components/ui/input";
import { useDebouncedValue } from "#/shared/hooks/use-debounce";

export const Route = createFileRoute("/(dashboard)/gerenciar-pecas/")({
	validateSearch: listPecasSearchSchema,
	head: () => ({
		meta: [
			{ title: "Peças — Garagem SaaS" },
			{
				name: "description",
				content: "Peças cadastradas e saldo de estoque.",
			},
		],
	}),
	component: GerenciarPecasPage,
});

function GerenciarPecasPage() {
	const search = Route.useSearch();
	const navigate = Route.useNavigate();
	const [searchInput, setSearchInput] = useState(search.search);
	const debouncedSearch = useDebouncedValue(searchInput, 400);

	useEffect(() => {
		if (debouncedSearch === search.search) return;
		navigate({ search: (prev) => ({ ...prev, search: debouncedSearch }) });
	}, [debouncedSearch, search.search, navigate]);

	const pecasQuery = usePecas(search);
	const deletePeca = useDeletePeca();

	async function handleDelete(id: string) {
		try {
			await deletePeca.mutateAsync(id);
			toast.success("Peça excluída.");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Falha ao excluir.");
		}
	}

	const columns = getPecaColumns(handleDelete);

	return (
		<PageContainer>
			<PageHeader
				title="Peças"
				description="Peças cadastradas e saldo de estoque."
				actions={
					<Button asChild>
						<Link to="/gerenciar-pecas/novo">Nova peça</Link>
					</Button>
				}
			/>

			<Input
				placeholder="Buscar por nome ou código..."
				value={searchInput}
				onChange={(event) => setSearchInput(event.target.value)}
				className="max-w-sm"
			/>

			<DataTable
				columns={columns}
				data={pecasQuery.data ?? []}
				emptyMessage="Nenhuma peça cadastrada."
			/>
		</PageContainer>
	);
}
