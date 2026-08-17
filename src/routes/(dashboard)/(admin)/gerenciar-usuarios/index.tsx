import { createFileRoute } from "@tanstack/react-router";
import type { RowSelectionState } from "@tanstack/react-table";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { toFriendlyLicenseError } from "#/core/license/messages";
import { getMemberColumns } from "#/domain/members/components/member-columns";
import {
	useApproveMember,
	useBanMember,
	useDeleteMember,
	useExportMembers,
	useMembers,
	useRejectMember,
	useUnbanMember,
} from "#/domain/members/hooks/use-members";
import { buildAndDownloadMembersExport } from "#/domain/members/lib/build-members-export";
import { listMembersSearchSchema } from "#/domain/members/schemas/member";
import { useActivePlans } from "#/domain/planos/hooks/use-planos";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "#/shared/components/ui/alert-dialog";
import { Button } from "#/shared/components/ui/button";
import { Card, CardContent } from "#/shared/components/ui/card";
import { DataTable } from "#/shared/components/ui/data-table";
import { Input } from "#/shared/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/shared/components/ui/select";
import { useDebouncedValue } from "#/shared/hooks/use-debounce";

// Estado da tabela vive na URL (não em useState) — link compartilhável,
// botão voltar funciona, refresh não perde o filtro.
export const Route = createFileRoute(
	"/(dashboard)/(admin)/gerenciar-usuarios/",
)({
	validateSearch: listMembersSearchSchema,
	head: () => ({
		meta: [
			{ title: "Usuários — Abyo" },
			{
				name: "description",
				content: "Members cadastrados na plataforma.",
			},
		],
	}),
	component: UsuariosPage,
});

const STATUS_LABELS = {
	all: "Todos",
	approved: "Aprovados",
	pending: "Pendentes",
	banned: "Banidos",
} as const;

const SORT_LABELS = {
	name_asc: "Nome (A-Z)",
	name_desc: "Nome (Z-A)",
	last_login_desc: "Último acesso",
	created_desc: "Cadastro recente",
} as const;

const SUBSCRIPTION_STATUS_LABELS = {
	all: "Todas",
	none: "Sem assinatura",
	trial: "Teste",
	pending: "Aguardando pagamento",
	active: "Ativa",
	past_due: "Atrasada",
	canceled: "Cancelada",
	expired: "Expirada",
} as const;

function UsuariosPage() {
	const search = Route.useSearch();
	const navigate = Route.useNavigate();
	const membersQuery = useMembers(search);
	const activePlansQuery = useActivePlans();
	const approveMember = useApproveMember();
	const rejectMember = useRejectMember();
	const banMember = useBanMember();
	const unbanMember = useUnbanMember();
	const deleteMember = useDeleteMember();
	const exportMembers = useExportMembers();
	const [searchInput, setSearchInput] = useState(search.search);
	const debouncedSearch = useDebouncedValue(searchInput, 500);
	const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
	const [bulkConfirm, setBulkConfirm] = useState<
		"ban" | "unban" | "delete" | null
	>(null);
	const [bulkRunning, setBulkRunning] = useState(false);
	const selectedIds = Object.keys(rowSelection).filter(
		(id) => rowSelection[id],
	);

	// Dispara a busca sozinha ao parar de digitar (400ms) — não precisa de
	// Enter/submit. Só navega quando o valor debounced realmente diverge do
	// que já está na URL, para não resetar a página em loop.
	useEffect(() => {
		if (debouncedSearch === search.search) return;
		navigate({
			search: (prev) => ({ ...prev, search: debouncedSearch, page: 1 }),
		});
	}, [debouncedSearch, search.search, navigate]);

	const total = membersQuery.data?.total ?? 0;

	async function handleApprove(userId: string) {
		try {
			await approveMember.mutateAsync(userId);
			toast.success("Usuário aprovado.");
		} catch (error) {
			toast.error(
				error instanceof Error
					? toFriendlyLicenseError(error.message)
					: "Falha ao aprovar.",
			);
		}
	}

	async function handleReject(userId: string) {
		try {
			await rejectMember.mutateAsync({ userId });
			toast.success("Usuário rejeitado.");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao rejeitar.",
			);
		}
	}

	async function handleBan(userId: string) {
		try {
			await banMember.mutateAsync({ userId });
			toast.success("Usuário banido.");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Falha ao banir.");
		}
	}

	async function handleUnban(userId: string) {
		try {
			await unbanMember.mutateAsync(userId);
			toast.success("Usuário desbanido.");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao desbanir.",
			);
		}
	}

	async function handleDelete(userId: string) {
		try {
			await deleteMember.mutateAsync(userId);
			toast.success("Usuário excluído.");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Falha ao excluir.");
		}
	}

	// Sem endpoint bulk — reaproveita a mutation de linha única por id, uma a
	// uma, e soma sucesso/falha (ex.: exclusão bloqueada por histórico
	// financeiro não derruba o restante do lote).
	async function handleBulkBan() {
		setBulkConfirm(null);
		setBulkRunning(true);
		let succeeded = 0;
		let failed = 0;
		for (const userId of selectedIds) {
			try {
				await banMember.mutateAsync({ userId });
				succeeded++;
			} catch {
				failed++;
			}
		}
		setBulkRunning(false);
		setRowSelection({});
		if (failed === 0) {
			toast.success(`${succeeded} usuário(s) banido(s).`);
		} else {
			toast.error(`${succeeded} banido(s), ${failed} falharam.`);
		}
	}

	async function handleBulkUnban() {
		setBulkConfirm(null);
		setBulkRunning(true);
		let succeeded = 0;
		let failed = 0;
		for (const userId of selectedIds) {
			try {
				await unbanMember.mutateAsync(userId);
				succeeded++;
			} catch {
				failed++;
			}
		}
		setBulkRunning(false);
		setRowSelection({});
		if (failed === 0) {
			toast.success(`${succeeded} usuário(s) desbanido(s).`);
		} else {
			toast.error(`${succeeded} desbanido(s), ${failed} falharam.`);
		}
	}

	async function handleBulkDelete() {
		setBulkConfirm(null);
		setBulkRunning(true);
		let succeeded = 0;
		let failed = 0;
		for (const userId of selectedIds) {
			try {
				await deleteMember.mutateAsync(userId);
				succeeded++;
			} catch {
				failed++;
			}
		}
		setBulkRunning(false);
		setRowSelection({});
		if (failed === 0) {
			toast.success(`${succeeded} usuário(s) excluído(s).`);
		} else {
			toast.error(
				`${succeeded} excluído(s), ${failed} falharam (histórico financeiro bloqueia exclusão — bana esses casos).`,
			);
		}
	}

	async function handleExport() {
		try {
			const members = await exportMembers.mutateAsync(selectedIds);
			buildAndDownloadMembersExport(members);
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao exportar.",
			);
		}
	}

	const columns = getMemberColumns({
		onApprove: handleApprove,
		onReject: handleReject,
		onBan: handleBan,
		onUnban: handleUnban,
		onDelete: handleDelete,
	});

	return (
		<PageContainer>
			<PageHeader
				title="Usuários"
				description="Members cadastrados na plataforma."
			/>

			<Card>
				<CardContent className="space-y-4">
					<div className="flex flex-wrap items-end gap-3">
						<div className="space-y-1 flex flex-col">
							<label htmlFor="member-search" className="text-sm font-medium">
								Buscar
							</label>
							<Input
								id="member-search"
								placeholder="Nome, e-mail ou telefone..."
								value={searchInput}
								onChange={(event) => setSearchInput(event.target.value)}
								className="w-56 h-9"
							/>
						</div>

						<div className="space-y-1">
							<span className="text-sm font-medium">Status</span>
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
								<SelectTrigger className="w-40">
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

						<div className="space-y-1">
							<span className="text-sm font-medium">Assinatura</span>
							<Select
								value={search.subscriptionStatus}
								onValueChange={(value) =>
									navigate({
										search: (prev) => ({
											...prev,
											subscriptionStatus:
												value as typeof search.subscriptionStatus,
											page: 1,
										}),
									})
								}
							>
								<SelectTrigger className="w-44">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{Object.entries(SUBSCRIPTION_STATUS_LABELS).map(
										([value, label]) => (
											<SelectItem key={value} value={value}>
												{label}
											</SelectItem>
										),
									)}
								</SelectContent>
							</Select>
						</div>

						<div className="space-y-1">
							<span className="text-sm font-medium">Plano</span>
							<Select
								value={search.planId}
								onValueChange={(value) =>
									navigate({
										search: (prev) => ({
											...prev,
											planId: value,
											page: 1,
										}),
									})
								}
							>
								<SelectTrigger className="w-44">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">Todos</SelectItem>
									{activePlansQuery.data?.map((plan) => (
										<SelectItem key={plan.id} value={plan.id}>
											{plan.name}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					</div>

					{selectedIds.length > 0 && (
						<div className="flex items-center justify-between rounded-md border bg-muted/40 px-4 py-2">
							<span className="text-sm font-medium">
								{selectedIds.length} usuário(s) selecionado(s)
							</span>
							<div className="flex gap-2">
								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={bulkRunning || exportMembers.isPending}
									onClick={handleExport}
								>
									{exportMembers.isPending
										? "Exportando..."
										: "Exportar selecionados"}
								</Button>
								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={bulkRunning}
									onClick={() => setBulkConfirm("ban")}
								>
									Banir selecionados
								</Button>
								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={bulkRunning}
									onClick={() => setBulkConfirm("unban")}
								>
									Desbanir selecionados
								</Button>
								<Button
									type="button"
									variant="destructive"
									size="sm"
									disabled={bulkRunning}
									onClick={() => setBulkConfirm("delete")}
								>
									Excluir selecionados
								</Button>
							</div>
						</div>
					)}

					<DataTable
						columns={columns}
						data={membersQuery.data?.members ?? []}
						emptyMessage="Nenhum usuário encontrado."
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

			<AlertDialog
				open={bulkConfirm === "ban"}
				onOpenChange={(open) => !open && setBulkConfirm(null)}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>
							Banir {selectedIds.length} usuário(s)?
						</AlertDialogTitle>
						<AlertDialogDescription>
							Esta ação afeta múltiplos usuários de uma vez e{" "}
							<strong>não pode ser desfeita automaticamente</strong> — todos
							perderão o acesso à plataforma imediatamente. Reverter depois
							exige ação manual de um seat, usuário por usuário.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancelar</AlertDialogCancel>
						<AlertDialogAction onClick={handleBulkBan}>
							Banir {selectedIds.length} usuário(s)
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>

			<AlertDialog
				open={bulkConfirm === "unban"}
				onOpenChange={(open) => !open && setBulkConfirm(null)}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>
							Desbanir {selectedIds.length} usuário(s)?
						</AlertDialogTitle>
						<AlertDialogDescription>
							Todos recuperam o acesso à plataforma imediatamente.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancelar</AlertDialogCancel>
						<AlertDialogAction onClick={handleBulkUnban}>
							Desbanir {selectedIds.length} usuário(s)
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>

			<AlertDialog
				open={bulkConfirm === "delete"}
				onOpenChange={(open) => !open && setBulkConfirm(null)}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>
							Excluir {selectedIds.length} usuário(s)?
						</AlertDialogTitle>
						<AlertDialogDescription>
							Esta ação é <strong>irreversível</strong> e afeta múltiplos
							usuários de uma vez. Todos os dados associados às contas serão
							permanentemente removidos. Usuários com histórico de envios,
							comissões ou saques são pulados automaticamente — bana-os em vez
							de excluir.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancelar</AlertDialogCancel>
						<AlertDialogAction
							onClick={handleBulkDelete}
							className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
						>
							Excluir {selectedIds.length} usuário(s) permanentemente
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</PageContainer>
	);
}
