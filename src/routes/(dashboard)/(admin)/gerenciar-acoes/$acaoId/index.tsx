import { createFileRoute, Link } from "@tanstack/react-router";
import type { RowSelectionState } from "@tanstack/react-table";
import { ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useAcoes } from "#/domain/acoes/hooks/use-acoes";
import {
	CUSTOMER_STATUS_LABEL,
	getFichaColumns,
} from "#/domain/fichas/components/ficha-columns";
import {
	useBulkUpdateFichaStatus,
	useFichas,
	useGetFichasForExtraction,
	useMarkFichasExtracted,
	useServicesForFichas,
	useUpdateFichaStatus,
} from "#/domain/fichas/hooks/use-fichas";
import { buildAndDownloadExtraction } from "#/domain/fichas/lib/build-extraction";
import { normalizeSearchTerm } from "#/domain/fichas/lib/normalize-search-term";
import { listAcaoFichasSearchSchema } from "#/domain/fichas/schemas/ficha";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Button } from "#/shared/components/ui/button";
import { Card, CardContent } from "#/shared/components/ui/card";
import { DataTable } from "#/shared/components/ui/data-table";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuLabel,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "#/shared/components/ui/dropdown-menu";
import { Input } from "#/shared/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/shared/components/ui/select";
import { useDebouncedValue } from "#/shared/hooks/use-debounce";

// Clientes enviados nesta ação especifica (via service_request.acaoId) —
// mesma tabela/lógica de extração de /clientes, só com `acaoId` travado no
// param da rota em vez de filtro solto (partnerId, sort não expostos aqui).
// Extração continua sendo por serviço (1 xlsx + zip por serviço), agrupada
// por baixo dos panos mesmo com o filtro de serviço em "Todos".
export const Route = createFileRoute(
	"/(dashboard)/(admin)/gerenciar-acoes/$acaoId/",
)({
	validateSearch: listAcaoFichasSearchSchema,
	head: () => ({
		meta: [
			{ title: "Detalhe da ação — Abyo" },
			{
				name: "description",
				content:
					"Clientes enviados nesta ação, através das solicitações vinculadas.",
			},
		],
	}),
	component: AcaoDetalhePage,
});

const STATUS_LABELS = {
	all: "Todos",
	...CUSTOMER_STATUS_LABEL,
} as const;

function AcaoDetalhePage() {
	const { acaoId } = Route.useParams();
	const rawSearch = Route.useSearch();
	const search = {
		...rawSearch,
		search: rawSearch.search.trim()
			? [normalizeSearchTerm(rawSearch.search.trim())]
			: [],
		acaoId,
		partnerId: "all" as const,
		matchCustomerName: false as const,
		sort: "name_asc" as const,
	};
	const navigate = Route.useNavigate();

	const acoesQuery = useAcoes();
	const acao = acoesQuery.data?.find((a) => a.id === acaoId);
	const servicesQuery = useServicesForFichas();

	const fichasQuery = useFichas(search);
	const getExtraction = useGetFichasForExtraction();
	const markExtracted = useMarkFichasExtracted();
	const updateStatus = useUpdateFichaStatus();
	const bulkUpdateStatus = useBulkUpdateFichaStatus();

	const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
	const [isExtracting, setIsExtracting] = useState(false);
	const [searchInput, setSearchInput] = useState(rawSearch.search);
	const debouncedSearch = useDebouncedValue(searchInput, 400);

	useEffect(() => {
		if (debouncedSearch === rawSearch.search) return;
		navigate({
			search: (prev) => ({ ...prev, search: debouncedSearch, page: 1 }),
		});
	}, [debouncedSearch, rawSearch.search, navigate]);
	// Seleção sobrevive à troca de página, mas `fichasQuery.data.fichas` só
	// tem a página atual — acumula id->serviceId de toda página já vista pra
	// conseguir agrupar a extração mesmo com seleção espalhada em várias
	// páginas.
	const [serviceIdById, setServiceIdById] = useState<Record<string, string>>(
		{},
	);

	useEffect(() => {
		const fichas = fichasQuery.data?.fichas;
		if (!fichas) return;
		setServiceIdById((prev) => {
			const next = { ...prev };
			for (const ficha of fichas) next[ficha.id] = ficha.serviceId;
			return next;
		});
	}, [fichasQuery.data]);

	const total = fichasQuery.data?.total ?? 0;
	const selectedIds = Object.keys(rowSelection).filter(
		(id) => rowSelection[id],
	);
	const canExtract = selectedIds.length > 0;

	async function handleChangeStatus(customerId: string, status: string) {
		try {
			await updateStatus.mutateAsync({
				customerId,
				status: status as Parameters<
					typeof updateStatus.mutateAsync
				>[0]["status"],
			});
			toast.success("Status atualizado.");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao atualizar status.",
			);
		}
	}

	const columns = getFichaColumns({ onChangeStatus: handleChangeStatus });

	async function handleBulkChangeStatus(status: string) {
		if (selectedIds.length === 0) return;
		try {
			const { count } = await bulkUpdateStatus.mutateAsync({
				customerIds: selectedIds,
				status: status as Parameters<
					typeof bulkUpdateStatus.mutateAsync
				>[0]["status"],
			});
			setRowSelection({});
			toast.success(`Status atualizado em ${count} cliente(s).`);
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao atualizar status.",
			);
		}
	}

	async function handleExtract() {
		if (selectedIds.length === 0) return;
		setIsExtracting(true);
		try {
			// Extração continua sendo por serviço (colunas/nomes de arquivo
			// dependem do serviço) — agrupa a seleção por serviceId e baixa um
			// zip/xlsx por grupo.
			const idsByService = new Map<string, string[]>();
			for (const id of selectedIds) {
				const serviceId = serviceIdById[id];
				if (!serviceId) continue;
				const list = idsByService.get(serviceId) ?? [];
				list.push(id);
				idsByService.set(serviceId, list);
			}

			for (const [serviceId, customerIds] of idsByService) {
				const data = await getExtraction.mutateAsync({
					serviceId,
					customerIds,
				});
				await buildAndDownloadExtraction(data);
				await markExtracted.mutateAsync({ serviceId, customerIds });
			}

			setRowSelection({});
			toast.success("Extração concluída.");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao extrair clientes.",
			);
		} finally {
			setIsExtracting(false);
		}
	}

	return (
		<PageContainer>
			<PageHeader
				title={acao?.nome ?? "Ação"}
				description="Clientes enviados nesta ação, através das solicitações vinculadas."
				actions={
					<div className="flex items-center gap-2">
						{canExtract && (
							<DropdownMenu>
								<DropdownMenuTrigger asChild>
									<Button
										type="button"
										variant="outline"
										disabled={bulkUpdateStatus.isPending}
									>
										Alterar status ({selectedIds.length})
										<ChevronDown className="size-4" />
									</Button>
								</DropdownMenuTrigger>
								<DropdownMenuContent align="end">
									<DropdownMenuLabel>Status de baixa</DropdownMenuLabel>
									<DropdownMenuSeparator />
									<DropdownMenuRadioGroup
										value=""
										onValueChange={handleBulkChangeStatus}
									>
										{Object.entries(CUSTOMER_STATUS_LABEL).map(
											([value, label]) => (
												<DropdownMenuRadioItem key={value} value={value}>
													{label}
												</DropdownMenuRadioItem>
											),
										)}
									</DropdownMenuRadioGroup>
								</DropdownMenuContent>
							</DropdownMenu>
						)}
						{canExtract && (
							<Button
								type="button"
								disabled={isExtracting}
								onClick={handleExtract}
							>
								{isExtracting
									? "Extraindo…"
									: `Extrair ${selectedIds.length} cliente(s)`}
							</Button>
						)}
						<Button variant="outline" asChild>
							<Link to="/gerenciar-acoes">Voltar</Link>
						</Button>
					</div>
				}
			/>

			<Card>
				<CardContent className="space-y-4">
					<div className="flex flex-wrap items-end gap-3">
						<div className="space-y-1 flex flex-col">
							<label htmlFor="ficha-search" className="text-sm font-medium">
								Buscar
							</label>
							<Input
								id="ficha-search"
								placeholder="Documento do cliente ou nome do parceiro..."
								value={searchInput}
								onChange={(event) => setSearchInput(event.target.value)}
								className="w-72"
							/>
						</div>

						<div className="space-y-1">
							<span className="text-sm font-medium">Serviço</span>
							<Select
								value={search.serviceId}
								onValueChange={(value) =>
									navigate({
										search: (prev) => ({ ...prev, serviceId: value, page: 1 }),
									})
								}
							>
								<SelectTrigger className="w-48">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">Todos</SelectItem>
									{servicesQuery.data?.map((service) => (
										<SelectItem key={service.id} value={service.id}>
											{service.title}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>

						<div className="space-y-1">
							<span className="text-sm font-medium">Status de baixa</span>
							<Select
								value={search.status}
								onValueChange={(value) =>
									navigate({
										search: (prev) => ({
											...prev,
											status: value as typeof search.status,
											page: 1,
										}),
									})
								}
							>
								<SelectTrigger className="w-48">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{Object.entries(STATUS_LABELS).map(([value, label]) => (
										<SelectItem key={value} value={value}>
											{label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					</div>

					<DataTable
						columns={columns}
						data={fichasQuery.data?.fichas ?? []}
						emptyMessage="Nenhum cliente encontrado nesta ação."
						getRowId={(row) => row.id}
						rowSelection={rowSelection}
						onRowSelectionChange={setRowSelection}
						pagination={{
							page: search.page,
							pageSize: search.pageSize,
							totalCount: total,
							onPageChange: (page) =>
								navigate({ search: (prev) => ({ ...prev, page }) }),
							onPageSizeChange: (pageSize) =>
								navigate({
									search: (prev) => ({ ...prev, pageSize, page: 1 }),
								}),
						}}
					/>
				</CardContent>
			</Card>
		</PageContainer>
	);
}
