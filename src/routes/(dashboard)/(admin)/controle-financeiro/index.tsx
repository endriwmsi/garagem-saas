import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getCommissionColumns } from "#/domain/comissoes/components/commission-columns";
import {
	useCommissionSummary,
	useCommissions,
	useSetCommissionStatus,
} from "#/domain/comissoes/hooks/use-comissoes";
import { listCommissionsSearchSchema } from "#/domain/comissoes/schemas/commission";
import {
	useApproveWithdrawal,
	useMarkWithdrawalPaid,
	useRejectWithdrawal,
	useWithdrawals,
} from "#/domain/saques/hooks/use-saques";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import { Card, CardContent } from "#/shared/components/ui/card";
import { formatCentsToBRL } from "#/shared/components/ui/currency-input";
import { DataTable } from "#/shared/components/ui/data-table";
import { Input } from "#/shared/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/shared/components/ui/select";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/shared/components/ui/table";
import { useDebouncedValue } from "#/shared/hooks/use-debounce";

export const Route = createFileRoute(
	"/(dashboard)/(admin)/controle-financeiro/",
)({
	validateSearch: listCommissionsSearchSchema,
	head: () => ({
		meta: [
			{ title: "Financeiro — Abyo" },
			{
				name: "description",
				content:
					"Comissões da rede de indicação, solicitações de saque e reconciliação de pagamentos.",
			},
		],
	}),
	component: FinanceiroPage,
});

const COMMISSION_STATUS_LABELS = {
	all: "Todos os status",
	pending: "Aguardando liberação",
	available: "Disponível",
	paid: "Pago",
	expired: "Expirado",
	cancelled: "Cancelado",
} as const;

const WITHDRAWAL_STATUS_LABELS = {
	pending: "Aguardando aprovação",
	approved: "Aprovado",
	paid: "Pago",
	rejected: "Rejeitado",
} as const;

function FinanceiroPage() {
	const search = Route.useSearch();
	const navigate = Route.useNavigate();

	const summaryQuery = useCommissionSummary();
	const commissionsQuery = useCommissions(search);
	const setCommissionStatus = useSetCommissionStatus();
	const [pendingId, setPendingId] = useState<string | null>(null);

	const withdrawalsQuery = useWithdrawals();
	const approveWithdrawal = useApproveWithdrawal();
	const rejectWithdrawal = useRejectWithdrawal();
	const markWithdrawalPaid = useMarkWithdrawalPaid();

	const [searchInput, setSearchInput] = useState(search.search);
	const debouncedSearch = useDebouncedValue(searchInput, 400);

	useEffect(() => {
		if (debouncedSearch === search.search) return;
		navigate({
			search: (prev) => ({ ...prev, search: debouncedSearch, page: 1 }),
		});
	}, [debouncedSearch, search.search, navigate]);

	const total = commissionsQuery.data?.total ?? 0;

	async function handleChangeStatus(
		id: string,
		status: Parameters<typeof setCommissionStatus.mutateAsync>[0]["status"],
	) {
		setPendingId(id);
		try {
			await setCommissionStatus.mutateAsync({ id, status });
			toast.success(
				`Comissão atualizada para "${COMMISSION_STATUS_LABELS[status]}".`,
			);
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao atualizar comissão.",
			);
		} finally {
			setPendingId(null);
		}
	}

	const columns = getCommissionColumns({
		onChangeStatus: handleChangeStatus,
		isPending: (id) => pendingId === id,
	});

	async function handleApproveWithdrawal(id: string) {
		try {
			await approveWithdrawal.mutateAsync(id);
			toast.success("Saque aprovado.");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Falha ao aprovar.");
		}
	}

	async function handleRejectWithdrawal(id: string) {
		try {
			await rejectWithdrawal.mutateAsync({ id });
			toast.success("Saque rejeitado.");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao rejeitar.",
			);
		}
	}

	async function handleMarkWithdrawalPaid(id: string) {
		try {
			await markWithdrawalPaid.mutateAsync(id);
			toast.success("Saque marcado como pago.");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao marcar como pago.",
			);
		}
	}

	return (
		<PageContainer>
			<PageHeader
				title="Financeiro"
				description="Comissões da rede de indicação, solicitações de saque e reconciliação de pagamentos."
			/>

			<div className="grid gap-4 sm:grid-cols-3">
				<Card>
					<CardContent>
						<p className="text-sm text-muted-foreground">Já sacado</p>
						<p className="text-2xl font-semibold">
							{formatCentsToBRL(summaryQuery.data?.paidInCents ?? 0)}
						</p>
					</CardContent>
				</Card>
				<Card className="border-blue-500/30">
					<CardContent>
						<p className="text-sm text-muted-foreground">Disponível</p>
						<p className="text-2xl font-semibold text-blue-700 dark:text-blue-400">
							{formatCentsToBRL(summaryQuery.data?.availableInCents ?? 0)}
						</p>
					</CardContent>
				</Card>
				<Card className="border-amber-500/30">
					<CardContent>
						<p className="text-sm text-muted-foreground">
							Aguardando liberação (carência de 7 dias)
						</p>
						<p className="text-2xl font-semibold text-amber-700 dark:text-amber-400">
							{formatCentsToBRL(summaryQuery.data?.pendingInCents ?? 0)}
						</p>
					</CardContent>
				</Card>
			</div>

			{withdrawalsQuery.data && withdrawalsQuery.data.length > 0 && (
				<Card>
					<CardContent className="space-y-4">
						<div>
							<h2 className="text-base font-semibold">Solicitações de saque</h2>
							<p className="text-sm text-muted-foreground">
								Members solicitaram saque do saldo disponível.
							</p>
						</div>

						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Member</TableHead>
									<TableHead>Valor</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Solicitado em</TableHead>
									<TableHead />
								</TableRow>
							</TableHeader>
							<TableBody>
								{withdrawalsQuery.data.map((withdrawal) => (
									<TableRow key={withdrawal.id}>
										<TableCell>{withdrawal.userName}</TableCell>
										<TableCell>
											{formatCentsToBRL(withdrawal.amountInCents)}
										</TableCell>
										<TableCell>
											<Badge
												variant={
													withdrawal.status === "paid"
														? "secondary"
														: withdrawal.status === "rejected"
															? "destructive"
															: "outline"
												}
											>
												{WITHDRAWAL_STATUS_LABELS[withdrawal.status]}
											</Badge>
										</TableCell>
										<TableCell>
											{withdrawal.requestedAt.toLocaleDateString("pt-BR")}
										</TableCell>
										<TableCell className="space-x-2 text-right">
											{withdrawal.status === "pending" && (
												<>
													<Button
														variant="outline"
														size="sm"
														onClick={() =>
															handleApproveWithdrawal(withdrawal.id)
														}
													>
														Aprovar
													</Button>
													<Button
														variant="ghost"
														size="sm"
														onClick={() =>
															handleRejectWithdrawal(withdrawal.id)
														}
													>
														Rejeitar
													</Button>
												</>
											)}
											{withdrawal.status === "approved" && (
												<Button
													variant="outline"
													size="sm"
													onClick={() =>
														handleMarkWithdrawalPaid(withdrawal.id)
													}
												>
													Marcar como pago
												</Button>
											)}
										</TableCell>
									</TableRow>
								))}
							</TableBody>
						</Table>
					</CardContent>
				</Card>
			)}

			<Card>
				<CardContent className="space-y-4">
					<div className="flex flex-wrap items-end gap-3">
						<div className="flex flex-col space-y-1">
							<label
								htmlFor="commission-search"
								className="text-sm font-medium"
							>
								Beneficiário ou pagador
							</label>
							<Input
								id="commission-search"
								placeholder="Buscar por nome..."
								value={searchInput}
								onChange={(event) => setSearchInput(event.target.value)}
								className="w-64"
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
								<SelectTrigger className="w-56">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{Object.entries(COMMISSION_STATUS_LABELS).map(
										([value, label]) => (
											<SelectItem key={value} value={value}>
												{label}
											</SelectItem>
										),
									)}
								</SelectContent>
							</Select>
						</div>
					</div>

					<DataTable
						columns={columns}
						data={commissionsQuery.data?.commissions ?? []}
						emptyMessage="Nenhuma comissão encontrada."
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
