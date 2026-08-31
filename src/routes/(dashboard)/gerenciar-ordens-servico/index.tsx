import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ordemServicoColumns } from "#/domain/ordens-servico/components/ordem-servico-columns";
import { useOrdensServico } from "#/domain/ordens-servico/hooks/use-ordens-servico";
import { listOrdensServicoSearchSchema } from "#/domain/ordens-servico/schemas/ordem-servico";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Button } from "#/shared/components/ui/button";
import { DataTable } from "#/shared/components/ui/data-table";
import { Input } from "#/shared/components/ui/input";
import { useDebouncedValue } from "#/shared/hooks/use-debounce";

export const Route = createFileRoute(
	"/(dashboard)/gerenciar-ordens-servico/",
)({
	validateSearch: listOrdensServicoSearchSchema,
	head: () => ({
		meta: [
			{ title: "Ordens de serviço — Garagem SaaS" },
			{
				name: "description",
				content: "Ordens de serviço da oficina.",
			},
		],
	}),
	component: GerenciarOrdensServicoPage,
});

function GerenciarOrdensServicoPage() {
	const search = Route.useSearch();
	const navigate = Route.useNavigate();
	const [searchInput, setSearchInput] = useState(search.search);
	const debouncedSearch = useDebouncedValue(searchInput, 400);

	useEffect(() => {
		if (debouncedSearch === search.search) return;
		navigate({ search: (prev) => ({ ...prev, search: debouncedSearch }) });
	}, [debouncedSearch, search.search, navigate]);

	const ordensServicoQuery = useOrdensServico(search);

	return (
		<PageContainer>
			<PageHeader
				title="Ordens de serviço"
				description="Ordens de serviço da oficina."
				actions={
					<Button asChild>
						<Link to="/gerenciar-ordens-servico/novo">Nova OS</Link>
					</Button>
				}
			/>

			<Input
				placeholder="Buscar por cliente ou placa..."
				value={searchInput}
				onChange={(event) => setSearchInput(event.target.value)}
				className="max-w-sm"
			/>

			<DataTable
				columns={ordemServicoColumns}
				data={ordensServicoQuery.data ?? []}
				emptyMessage="Nenhuma ordem de serviço cadastrada."
			/>
		</PageContainer>
	);
}
