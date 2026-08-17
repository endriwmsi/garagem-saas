import { createFileRoute, Link } from "@tanstack/react-router";
import {
	ArrowLeft,
	CheckCircle2,
	Clock,
	ListChecks,
	Mail,
	Phone,
	QrCode,
	User,
	Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { authClient } from "#/core/auth/client";
import { getEnvioCustomerColumns } from "#/domain/solicitacoes/components/envio-customer-columns";
import {
	useCreatePixCharge,
	useEnvio,
	usePixChargeStatus,
	useProcessCustomer,
} from "#/domain/solicitacoes/hooks/use-envios";
import {
	PAYMENT_STATUS_BADGE_CLASSNAME,
	STATUS_BADGE_CLASSNAME,
	STATUS_LABELS,
} from "#/domain/solicitacoes/lib/solicitacoes";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { PixPaymentModal } from "#/shared/components/pix-payment-modal";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";
import { DataTable } from "#/shared/components/ui/data-table";
import { cn, formatCurrency } from "#/shared/lib/utils";

const PAYMENT_STATUS_LABEL: Record<string, string> = {
	pending: "Pendente",
	confirmed: "Confirmado",
	overdue: "Atrasado",
	refunded: "Reembolsado",
	failed: "Falhou",
};

export const Route = createFileRoute(
	"/(dashboard)/solicitacoes/$solicitacaoId/",
)({
	head: () => ({
		meta: [
			{ title: "Detalhes da solicitação — Abyo" },
			{
				name: "description",
				content: "Detalhes e pagamento de uma solicitação de serviço.",
			},
		],
	}),
	component: DetalheSolicitacaoPage,
});

function DetalheSolicitacaoPage() {
	const { solicitacaoId } = Route.useParams();
	const envioQuery = useEnvio(solicitacaoId);
	const { data: session } = authClient.useSession();
	const createPixCharge = useCreatePixCharge();
	const processCustomer = useProcessCustomer();
	const [qrCode, setQrCode] = useState<{
		brCode: string;
		qrCodeImage: string;
	} | null>(null);
	const [pixChargeId, setPixChargeId] = useState<string | undefined>();
	const [paymentOpen, setPaymentOpen] = useState(false);
	const chargeStatus = usePixChargeStatus(pixChargeId, {
		enabled: Boolean(qrCode),
	});
	const isConfirmed = chargeStatus.data?.status === "confirmed";

	// Assim que o polling detecta a confirmação, busca o envio de novo pra
	// atualizar o badge de pagamento lá em cima sem precisar recarregar a
	// página.
	// biome-ignore lint/correctness/useExhaustiveDependencies: só deve rodar quando isConfirmed muda, não a cada render de envioQuery
	useEffect(() => {
		if (isConfirmed) envioQuery.refetch();
	}, [isConfirmed]);

	if (envioQuery.isPending) {
		return (
			<PageContainer>
				<p className="text-muted-foreground">Carregando…</p>
			</PageContainer>
		);
	}
	if (!envioQuery.data) {
		return (
			<PageContainer>
				<p className="text-muted-foreground">Envio não encontrado.</p>
			</PageContainer>
		);
	}

	const { request, customers } = envioQuery.data;
	const user = session?.user;
	const isOwnerOfRequest = user?.id === request.userId;
	const isSeat = user?.accountType === "seat";

	async function handleStatusChange(customerId: string, status: string) {
		try {
			await processCustomer.mutateAsync({
				customerId,
				status: status as (typeof customers)[number]["status"],
			});
			toast.success("Status atualizado.");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao atualizar.",
			);
		}
	}

	const columns = getEnvioCustomerColumns({
		isSeat: Boolean(isSeat),
		onStatusChange: handleStatusChange,
	});

	const paymentBadgeStatus = request.paid ? "confirmed" : request.paymentStatus;
	const paymentBadgeLabel = request.paid
		? "Pago"
		: (PAYMENT_STATUS_LABEL[request.paymentStatus] ?? request.paymentStatus);

	return (
		<PageContainer>
			<Button variant="ghost" size="sm" className="-ml-2 w-fit" asChild>
				<Link
					to="/solicitacoes"
					search={{
						search: "",
						status: "all",
						paymentStatus: "all",
						serviceId: "all",
						page: 1,
						pageSize: 20,
					}}
				>
					<ArrowLeft className="size-4" />
					Voltar para solicitações
				</Link>
			</Button>

			<PageHeader
				title={request.serviceTitle}
				description={`${request.quantity} cliente(s) · ${formatCurrency(request.totalPriceInCents)} · ${request.createdAt.toLocaleDateString("pt-BR")}`}
			/>

			<Card>
				<CardContent className="grid grid-cols-1 gap-x-6 gap-y-6 sm:grid-cols-2 lg:grid-cols-5">
					<div className="flex items-center gap-4">
						<User className="size-6 shrink-0 text-muted-foreground" />
						<div className="min-w-0">
							<p className="text-sm text-muted-foreground">Solicitado por:</p>
							<p className="truncate text-lg font-semibold">
								{request.requesterName}
							</p>
						</div>
					</div>
					<div className="flex items-center gap-4">
						<Mail className="size-6 shrink-0 text-muted-foreground" />
						<div className="min-w-0">
							<p className="text-sm text-muted-foreground">E-mail:</p>
							<p className="truncate text-lg font-semibold">
								{request.requesterEmail}
							</p>
						</div>
					</div>
					<div className="flex items-center gap-4">
						<Phone className="size-6 shrink-0 text-muted-foreground" />
						<div className="min-w-0">
							<p className="text-sm text-muted-foreground">Telefone:</p>
							<p className="truncate text-lg font-semibold">
								{request.requesterPhone ?? "—"}
							</p>
						</div>
					</div>
					<div className="flex items-center gap-4">
						<ListChecks className="size-6 shrink-0 text-muted-foreground" />
						<div className="min-w-0">
							<p className="text-sm text-muted-foreground">Status:</p>
							<Badge
								variant="outline"
								className={cn(
									"rounded-md px-3 py-1 text-sm",
									STATUS_BADGE_CLASSNAME[request.status],
								)}
							>
								{(STATUS_LABELS as Record<string, string>)[request.status] ??
									request.status}
							</Badge>
						</div>
					</div>
					{request.paid ? (
						<div className="flex items-center gap-4">
							<CheckCircle2 className="size-6 shrink-0 text-emerald-600 dark:text-emerald-400" />
							<div className="min-w-0">
								<p className="text-sm text-muted-foreground">Pago em:</p>
								<p className="text-lg font-semibold">
									{request.paidAt?.toLocaleDateString("pt-BR")}
								</p>
							</div>
						</div>
					) : (
						<div className="flex items-center gap-4">
							<Clock className="size-6 shrink-0 text-amber-600 dark:text-amber-400" />
							<div className="min-w-0">
								<p className="text-sm text-muted-foreground">Pagamento:</p>
								<div className="flex flex-wrap items-center gap-2">
									<Badge
										variant="outline"
										className={cn(
											"rounded-md px-3 py-1 text-sm",
											PAYMENT_STATUS_BADGE_CLASSNAME[paymentBadgeStatus],
										)}
									>
										{paymentBadgeLabel}
									</Badge>
									{request.paymentMode === "on_success" && (
										<Badge
											variant="outline"
											className="rounded-md border-violet-200/60 bg-violet-50/50 px-3 py-1 text-sm text-violet-700 dark:border-violet-900/30 dark:bg-violet-950/20 dark:text-violet-400"
										>
											No êxito
										</Badge>
									)}
								</div>
							</div>
						</div>
					)}
				</CardContent>
			</Card>

			{isOwnerOfRequest && !request.paid && (
				<Card
					className={cn(
						"border-l-4",
						isConfirmed ? "border-l-emerald-500" : "border-l-amber-500",
					)}
				>
					<CardContent className="flex items-center justify-between">
						<div className="flex items-center gap-2 text-sm font-medium">
							{isConfirmed ? (
								<CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
							) : (
								<Clock className="size-4 text-amber-600 dark:text-amber-400" />
							)}
							{isConfirmed ? "Pagamento confirmado" : "Pagamento pendente"}
						</div>
						{!isConfirmed && (
							<Button
								size="sm"
								disabled={createPixCharge.isPending}
								onClick={async () => {
									if (qrCode) {
										setPaymentOpen(true);
										return;
									}
									try {
										const result = await createPixCharge.mutateAsync([
											request.id,
										]);
										setPixChargeId(result.pixChargeId);
										setQrCode(result.qrCode);
										setPaymentOpen(true);
									} catch (error) {
										toast.error(
											error instanceof Error
												? error.message
												: "Falha ao gerar a cobrança PIX.",
										);
									}
								}}
							>
								<QrCode className="size-4" />
								{qrCode ? "Ver cobrança PIX" : "Gerar cobrança PIX"}
							</Button>
						)}
					</CardContent>
				</Card>
			)}

			<PixPaymentModal
				open={paymentOpen}
				onOpenChange={setPaymentOpen}
				title="Pagamento PIX"
				description={request.serviceTitle}
				valueInCents={request.totalPriceInCents}
				status={isConfirmed ? "confirmed" : "pending"}
				qrCode={qrCode}
			/>

			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Users className="size-4 text-muted-foreground" />
						Clientes
						<Badge variant="secondary" className="rounded-md font-normal">
							{customers.length}
						</Badge>
					</CardTitle>
				</CardHeader>
				<CardContent>
					<DataTable
						columns={columns}
						data={customers}
						emptyMessage="Nenhum cliente."
					/>
				</CardContent>
			</Card>
		</PageContainer>
	);
}
