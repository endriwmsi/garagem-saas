import { createFileRoute } from "@tanstack/react-router";
import type { RowSelectionState } from "@tanstack/react-table";
import { TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useAcoes } from "#/domain/acoes/hooks/use-acoes";
import { getFichaColumns } from "#/domain/fichas/components/ficha-columns";
import {
	useFichas,
	useGetFichasForExtraction,
	useMarkFichasExtracted,
	usePartnersForFichas,
	useServicesForFichas,
	useUpdateFichaStatus,
} from "#/domain/fichas/hooks/use-fichas";
import { buildAndDownloadExtraction } from "#/domain/fichas/lib/build-extraction";
import { normalizeSearchTerm } from "#/domain/fichas/lib/normalize-search-term";
import { listFichasSearchSchema } from "#/domain/fichas/schemas/ficha";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Button } from "#/shared/components/ui/button";
import { Card, CardContent } from "#/shared/components/ui/card";
import { Combobox } from "#/shared/components/ui/combobox";
import { DataTable } from "#/shared/components/ui/data-table";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/shared/components/ui/select";
import { TagInput } from "#/shared/components/ui/tag-input";

// Estado da tabela vive na URL (não em useState) — link compartilhável,
// botão voltar funciona, refresh não perde o filtro.
export const Route = createFileRoute(
	"/(dashboard)/(admin)/gerenciar-clientes/",
)({
	validateSearch: listFichasSearchSchema,
	head: () => ({
		meta: [
			{ title: "Clientes — Abyo" },
			{
				name: "description",
				content: "Todos os clientes finais enviados nos envios da plataforma.",
			},
		],
	}),
	component: ClientesPage,
});

const STATUS_LABELS = {
	all: "Todos",
	aguardando: "Aguardando",
	em_analise: "Em análise",
	aprovado: "Aprovado",
	reprovado: "Reprovado",
	baixas_iniciadas: "Baixas iniciadas",
	baixas_completas: "Baixas completas",
	baixas_negadas: "Baixas negadas",
	entrar_em_contato: "Entrar em contato",
} as const;

const SORT_LABELS = {
	name_asc: "Nome (A-Z)",
	name_desc: "Nome (Z-A)",
	created_desc: "Cadastro recente",
} as const;

function ClientesPage() {
	const search = Route.useSearch();
	const navigate = Route.useNavigate();
	const fichasQuery = useFichas(search);
	const acoesQuery = useAcoes();
	const servicesQuery = useServicesForFichas();
	const partnersQuery = usePartnersForFichas();
	const getExtraction = useGetFichasForExtraction();
	const markExtracted = useMarkFichasExtracted();
	const updateStatus = useUpdateFichaStatus();

	const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
	const [isExtracting, setIsExtracting] = useState(false);

	// Selecionar clientes de um serviço e depois trocar o filtro de serviço
	// deixaria ids de outro serviço "presos" na seleção — mais seguro limpar.
	// biome-ignore lint/correctness/useExhaustiveDependencies: dispara de propósito só quando o filtro de serviço muda, não usa o valor no corpo
	useEffect(() => {
		setRowSelection({});
	}, [search.serviceId]);

	const total = fichasQuery.data?.total ?? 0;
	const selectedPartner = partnersQuery.data?.find(
		(partner) => partner.id === search.partnerId,
	);
	const showPartnerNeverRequested =
		!fichasQuery.isFetching && search.partnerId !== "all" && total === 0;
	const selectedIds = Object.keys(rowSelection).filter(
		(id) => rowSelection[id],
	);
	const canExtract = search.serviceId !== "all" && selectedIds.length > 0;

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

	async function handleExtract() {
		if (search.serviceId === "all" || selectedIds.length === 0) return;
		setIsExtracting(true);
		try {
			const data = await getExtraction.mutateAsync({
				serviceId: search.serviceId,
				customerIds: selectedIds,
			});
			await buildAndDownloadExtraction(data);
			await markExtracted.mutateAsync({
				serviceId: search.serviceId,
				customerIds: selectedIds,
			});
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
				title="Clientes"
				description="Todos os clientes finais enviados nos envios da plataforma."
				actions={
					canExtract && (
						<Button
							type="button"
							disabled={isExtracting}
							onClick={handleExtract}
						>
							{isExtracting
								? "Extraindo…"
								: `Extrair ${selectedIds.length} cliente(s)`}
						</Button>
					)
				}
			/>

			<Card>
				<CardContent className="space-y-4">
					<div className="flex flex-wrap items-end gap-3">
						<div className="space-y-1 flex flex-col">
							<label htmlFor="ficha-search" className="text-sm font-medium">
								Buscar
							</label>
							<TagInput
								id="ficha-search"
								placeholder="Nome, e-mail ou CPF/CNPJ..."
								value={search.search}
								onChange={(values) =>
									navigate({
										search: (prev) => ({
											...prev,
											search: values.map(normalizeSearchTerm),
											page: 1,
										}),
									})
								}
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
							<span className="text-sm font-medium">Ação</span>
							<Select
								value={search.acaoId}
								onValueChange={(value) =>
									navigate({
										search: (prev) => ({ ...prev, acaoId: value, page: 1 }),
									})
								}
							>
								<SelectTrigger className="w-44">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">Todas</SelectItem>
									{acoesQuery.data?.map((acao) => (
										<SelectItem key={acao.id} value={acao.id}>
											{acao.nome}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>

						<div className="space-y-1 flex flex-col">
							<span className="text-sm font-medium">Parceiro</span>
							<Combobox
								className="w-56"
								placeholder="Todos"
								searchPlaceholder="Buscar por nome ou e-mail..."
								emptyMessage="Nenhum parceiro encontrado."
								value={search.partnerId}
								onValueChange={(value) =>
									navigate({
										search: (prev) => ({ ...prev, partnerId: value, page: 1 }),
									})
								}
								options={[
									{ value: "all", label: "Todos" },
									...(partnersQuery.data?.map((partner) => ({
										value: partner.id,
										label: partner.name,
										keywords: partner.email,
									})) ?? []),
								]}
							/>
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

						<div className="space-y-1">
							<span className="text-sm font-medium">Ordenar por</span>
							<Select
								value={search.sort}
								onValueChange={(value) =>
									navigate({
										search: (prev) => ({
											...prev,
											sort: value as typeof search.sort,
											page: 1,
										}),
									})
								}
							>
								<SelectTrigger className="w-48">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{Object.entries(SORT_LABELS).map(([value, label]) => (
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
						emptyMessage={
							showPartnerNeverRequested ? (
								<div className="flex flex-col items-center justify-center gap-2 text-center">
									<TriangleAlert className="size-8 text-amber-500" />
									<p className="font-medium text-amber-600 dark:text-amber-500">
										{selectedPartner
											? `${selectedPartner.name} nunca solicitou nenhum serviço.`
											: "Esse parceiro nunca solicitou nenhum serviço."}
									</p>
								</div>
							) : (
								"Nenhum cliente encontrado."
							)
						}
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

					{search.serviceId === "all" && selectedIds.length > 0 && (
						<p className="text-sm text-muted-foreground">
							Selecione um serviço específico no filtro para poder extrair os
							clientes selecionados.
						</p>
					)}
				</CardContent>
			</Card>
		</PageContainer>
	);
}
