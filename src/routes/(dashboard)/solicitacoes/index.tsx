import { createFileRoute, Link } from "@tanstack/react-router";
import type { RowSelectionState } from "@tanstack/react-table";
import { motion, type Variants } from "framer-motion";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getEnvioColumns } from "#/domain/solicitacoes/components/envio-columns";
import {
	useCreatePixCharge,
	useEnvios,
	usePixChargeStatus,
} from "#/domain/solicitacoes/hooks/use-envios";
import {
	PAYMENT_STATUS_LABELS,
	STATUS_LABELS,
} from "#/domain/solicitacoes/lib/solicitacoes";
import { listEnviosSearchSchema } from "#/domain/solicitacoes/schemas/envio";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { PixPaymentModal } from "#/shared/components/pix-payment-modal";
import { Button } from "#/shared/components/ui/button";
import { Card, CardContent } from "#/shared/components/ui/card";
import { DataTable } from "#/shared/components/ui/data-table";
import { DataTableSkeleton } from "#/shared/components/ui/data-table-skeleton";
import { Input } from "#/shared/components/ui/input";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/shared/components/ui/select";
import { useDebouncedValue } from "#/shared/hooks/use-debounce";

export const Route = createFileRoute("/(dashboard)/solicitacoes/")({
	validateSearch: listEnviosSearchSchema,
	head: () => ({
		meta: [
			{ title: "Minhas solicitações — Abyo" },
			{
				name: "description",
				content: "Acompanhe o status e pague suas solicitações de serviço.",
			},
		],
	}),
	component: SolicitacoesPage,
});

const containerVariants: Variants = {
	hidden: {},
	show: { transition: { staggerChildren: 0.08 } },
};

const itemVariants: Variants = {
	hidden: { opacity: 0, y: 12 },
	show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } },
};

function SolicitacoesPage() {
	const search = Route.useSearch();
	const navigate = Route.useNavigate();
	const { user } = Route.useRouteContext();
	const isMember = user.accountType === "member";
	const enviosQuery = useEnvios(search);
	const [searchInput, setSearchInput] = useState(search.search);
	const debouncedSearch = useDebouncedValue(searchInput, 400);
	const [rowSelection, setRowSelection] = useState<RowSelectionState>({});

	const createPixCharge = useCreatePixCharge();
	const [paymentOpen, setPaymentOpen] = useState(false);
	const [pixChargeId, setPixChargeId] = useState<string | undefined>();
	const [qrCode, setQrCode] = useState<{
		brCode: string;
		qrCodeImage: string;
	} | null>(null);
	// Total pago nesta cobrança — capturado no momento da geração, porque a
	// seleção (`rowSelection`) é limpa assim que o pagamento confirma.
	const [paymentInfo, setPaymentInfo] = useState<{
		count: number;
		totalInCents: number;
	} | null>(null);
	const chargeStatus = usePixChargeStatus(pixChargeId, {
		enabled: paymentOpen,
	});
	const isConfirmed = chargeStatus.data?.status === "confirmed";

	// Dispara a busca sozinha ao parar de digitar — não precisa de Enter.
	useEffect(() => {
		if (debouncedSearch === search.search) return;
		navigate({
			search: (prev) => ({ ...prev, search: debouncedSearch, page: 1 }),
		});
	}, [debouncedSearch, search.search, navigate]);

	// Confirmado enquanto o modal segue aberto: atualiza a tabela, limpa a
	// seleção (as linhas pagas deixam de ser selecionáveis de qualquer jeito) e
	// fecha o modal sozinho depois de um instante — dá tempo do usuário ver a
	// mensagem de sucesso antes de sumir.
	// biome-ignore lint/correctness/useExhaustiveDependencies: só deve rodar quando isConfirmed muda
	useEffect(() => {
		if (isConfirmed) {
			enviosQuery.refetch();
			setRowSelection({});
			const timeout = setTimeout(() => setPaymentOpen(false), 1500);
			return () => clearTimeout(timeout);
		}
	}, [isConfirmed]);

	const total = enviosQuery.data?.total ?? 0;
	const selectedIds = Object.keys(rowSelection).filter(
		(id) => rowSelection[id],
	);

	async function handlePaySelected() {
		if (selectedIds.length === 0) return;
		try {
			const totalInCents = (enviosQuery.data?.envios ?? [])
				.filter((envio) => selectedIds.includes(envio.id))
				.reduce((sum, envio) => sum + envio.totalPriceInCents, 0);
			const result = await createPixCharge.mutateAsync(selectedIds);
			setPixChargeId(result.pixChargeId);
			setQrCode(result.qrCode);
			setPaymentInfo({ count: selectedIds.length, totalInCents });
			setPaymentOpen(true);
		} catch (error) {
			toast.error(
				error instanceof Error
					? error.message
					: "Falha ao gerar a cobrança PIX.",
			);
		}
	}

	const columns = getEnvioColumns({ withSelection: isMember });

	const columnCount = columns.length;

	return (
		<PageContainer>
			<motion.div initial="hidden" animate="show" variants={itemVariants}>
				<PageHeader
					title="Minhas Solicitações de Serviço"
					description="Acompanhe o status e realize o pagamento das suas solicitações de serviço."
					actions={
						<div className="flex items-center gap-2">
							{isMember && selectedIds.length > 0 && (
								<Button
									variant="outline"
									disabled={createPixCharge.isPending}
									onClick={handlePaySelected}
								>
									{createPixCharge.isPending
										? "Gerando cobrança…"
										: `Pagar selecionadas (${selectedIds.length})`}
								</Button>
							)}
							{isMember && (
								<Button asChild>
									<Link to="/solicitacoes/nova" search={{ serviceId: "" }}>
										Nova solicitação
									</Link>
								</Button>
							)}
						</div>
					}
				/>
			</motion.div>

			<motion.div
				initial="hidden"
				animate="show"
				variants={containerVariants}
				className="contents"
			>
				<Card>
					<CardContent className="space-y-4">
						<motion.div
							variants={itemVariants}
							className="flex flex-wrap items-end gap-3"
						>
							<div className="space-y-1 flex flex-col">
								<label htmlFor="envio-search" className="text-sm font-medium">
									Solicitante
								</label>
								<Input
									id="envio-search"
									placeholder="Buscar por nome..."
									value={searchInput}
									onChange={(event) => setSearchInput(event.target.value)}
									className="w-56 h-9"
								/>
							</div>

							<div className="space-y-1">
								<span className="text-sm font-medium">Status do envio</span>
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
								<span className="text-sm font-medium">Status do pagamento</span>
								<Select
									value={search.paymentStatus}
									onValueChange={(value) =>
										navigate({
											search: (prev) => ({
												...prev,
												paymentStatus: value as typeof search.paymentStatus,
												page: 1,
											}),
										})
									}
								>
									<SelectTrigger className="w-48">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{Object.entries(PAYMENT_STATUS_LABELS).map(
											([value, label]) => (
												<SelectItem key={value} value={value}>
													{label}
												</SelectItem>
											),
										)}
									</SelectContent>
								</Select>
							</div>
						</motion.div>

						<motion.div variants={itemVariants}>
							{enviosQuery.isLoading ? (
								<DataTableSkeleton columnCount={columnCount} />
							) : (
								<DataTable
									columns={columns}
									data={enviosQuery.data?.envios ?? []}
									emptyMessage={
										total === 0 && isMember ? (
											<div className="flex flex-col items-center gap-3 py-6">
												<span>Você ainda não fez nenhuma solicitação.</span>
												<Button asChild>
													<Link
														to="/solicitacoes/nova"
														search={{ serviceId: "" }}
													>
														Fazer primeira solicitação
													</Link>
												</Button>
											</div>
										) : (
											"Nenhum envio encontrado."
										)
									}
									getRowId={(row) => row.id}
									rowSelection={rowSelection}
									onRowSelectionChange={setRowSelection}
									enableRowSelection={(row) => !row.paid}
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
							)}
						</motion.div>
					</CardContent>
				</Card>
			</motion.div>

			<PixPaymentModal
				open={paymentOpen}
				onOpenChange={(open) => {
					setPaymentOpen(open);
					if (!open) {
						setQrCode(null);
						setPixChargeId(undefined);
						setPaymentInfo(null);
					}
				}}
				title="Pagamento PIX"
				description={
					paymentInfo
						? paymentInfo.count === 1
							? "1 solicitação"
							: `${paymentInfo.count} solicitações`
						: undefined
				}
				valueInCents={paymentInfo?.totalInCents ?? 0}
				status={isConfirmed ? "confirmed" : "pending"}
				qrCode={qrCode}
			/>
		</PageContainer>
	);
}
