import { Link } from "@tanstack/react-router";
import type { ColumnDef } from "@tanstack/react-table";
import { MoreHorizontal } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { DEFAULT_ACAO_DETAIL_SEARCH } from "#/domain/fichas/lib/default-acao-detail-search";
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
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "#/shared/components/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "#/shared/components/ui/dropdown-menu";
import { Input } from "#/shared/components/ui/input";
import { Textarea } from "#/shared/components/ui/textarea";
import type { listEnvios } from "../server/list-envios";

export type Envio = Awaited<ReturnType<typeof listEnvios>>["envios"][number];

function formatCurrency(cents: number) {
	return (cents / 100).toLocaleString("pt-BR", {
		style: "currency",
		currency: "BRL",
	});
}

const STATUS_LABEL: Record<string, string> = {
	pending: "Pendente",
	processing: "Em processamento",
	completed: "Concluído",
	cancelled: "Cancelado",
	rejected: "Rejeitado",
};

const PAYMENT_STATUS_LABEL: Record<string, string> = {
	pending: "Pendente",
	confirmed: "Confirmado",
	overdue: "Atrasado",
	refunded: "Reembolsado",
	failed: "Falhou",
};

const STATUS_BADGE_CLASSNAME: Record<string, string> = {
	pending:
		"border-amber-200/60 bg-amber-50/50 text-amber-700 dark:border-amber-900/30 dark:bg-amber-950/20 dark:text-amber-400",
	processing:
		"border-blue-200/60 bg-blue-50/50 text-blue-700 dark:border-blue-900/30 dark:bg-blue-950/20 dark:text-blue-400",
	completed:
		"border-emerald-200/60 bg-emerald-50/50 text-emerald-700 dark:border-emerald-900/30 dark:bg-emerald-950/20 dark:text-emerald-400",
	cancelled: "border-muted-foreground/20 bg-muted/50 text-muted-foreground",
	rejected:
		"border-red-200/60 bg-red-50/50 text-red-700 dark:border-red-900/30 dark:bg-red-950/20 dark:text-red-400",
};

const PAYMENT_STATUS_BADGE_CLASSNAME: Record<string, string> = {
	pending:
		"border-amber-200/60 bg-amber-50/50 text-amber-700 dark:border-amber-900/30 dark:bg-amber-950/20 dark:text-amber-400",
	confirmed:
		"border-emerald-200/60 bg-emerald-50/50 text-emerald-700 dark:border-emerald-900/30 dark:bg-emerald-950/20 dark:text-emerald-400",
	overdue:
		"border-red-200/60 bg-red-50/50 text-red-700 dark:border-red-900/30 dark:bg-red-950/20 dark:text-red-400",
	refunded:
		"border-blue-200/60 bg-blue-50/50 text-blue-700 dark:border-blue-900/30 dark:bg-blue-950/20 dark:text-blue-400",
	failed:
		"border-red-200/60 bg-red-50/50 text-red-700 dark:border-red-900/30 dark:bg-red-950/20 dark:text-red-400",
};

type EnvioActions = {
	onDelete: (id: string) => Promise<void>;
	onNotify: (data: {
		serviceRequestId: string;
		title: string;
		message: string;
	}) => Promise<void>;
};

function EnvioRowActions({
	envio,
	actions,
}: {
	envio: Envio;
	actions: EnvioActions;
}) {
	const [confirming, setConfirming] = useState<"delete" | "notify" | null>(
		null,
	);
	const [title, setTitle] = useState("");
	const [message, setMessage] = useState("");
	const [isSending, setIsSending] = useState(false);

	async function handleSendNotification() {
		if (!title.trim() || !message.trim()) {
			toast.error("Preencha título e mensagem.");
			return;
		}
		setIsSending(true);
		try {
			await actions.onNotify({
				serviceRequestId: envio.id,
				title: title.trim(),
				message: message.trim(),
			});
			toast.success("Usuário notificado.");
			setConfirming(null);
			setTitle("");
			setMessage("");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao notificar.",
			);
		} finally {
			setIsSending(false);
		}
	}

	return (
		<>
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button variant="ghost" size="icon" className="size-8">
						<MoreHorizontal className="size-4" />
						<span className="sr-only">Ações</span>
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end">
					<DropdownMenuItem asChild>
						<Link
							to="/solicitacoes/$solicitacaoId"
							params={{ solicitacaoId: envio.id }}
						>
							Visualizar
						</Link>
					</DropdownMenuItem>
					<DropdownMenuItem onSelect={() => setConfirming("notify")}>
						Notificar usuário
					</DropdownMenuItem>
					<DropdownMenuItem
						variant="destructive"
						onSelect={() => setConfirming("delete")}
					>
						Excluir
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>

			<AlertDialog
				open={confirming === "delete"}
				onOpenChange={(open) => !open && setConfirming(null)}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Excluir solicitação?</AlertDialogTitle>
						<AlertDialogDescription>
							Esta ação é <strong>irreversível</strong>. Todos os clientes,
							campos preenchidos e documentos desta solicitação serão
							permanentemente removidos. Solicitações que já geraram comissão
							não podem ser excluídas.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancelar</AlertDialogCancel>
						<AlertDialogAction
							onClick={async () => {
								try {
									await actions.onDelete(envio.id);
									toast.success("Solicitação excluída.");
								} catch (error) {
									toast.error(
										error instanceof Error
											? error.message
											: "Falha ao excluir.",
									);
								}
								setConfirming(null);
							}}
							className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
						>
							Excluir permanentemente
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>

			<Dialog
				open={confirming === "notify"}
				onOpenChange={(open) => !open && setConfirming(null)}
			>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Notificar {envio.userName}</DialogTitle>
					</DialogHeader>
					<div className="space-y-3">
						<div className="space-y-1">
							<label htmlFor="notify-title" className="text-sm font-medium">
								Título
							</label>
							<Input
								id="notify-title"
								value={title}
								onChange={(event) => setTitle(event.target.value)}
							/>
						</div>
						<div className="space-y-1">
							<label htmlFor="notify-message" className="text-sm font-medium">
								Mensagem
							</label>
							<Textarea
								id="notify-message"
								rows={4}
								value={message}
								onChange={(event) => setMessage(event.target.value)}
							/>
						</div>
					</div>
					<DialogFooter>
						<Button
							variant="outline"
							onClick={() => setConfirming(null)}
							disabled={isSending}
						>
							Cancelar
						</Button>
						<Button onClick={handleSendNotification} disabled={isSending}>
							{isSending ? "Enviando…" : "Enviar"}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}

export function getEnvioAdminColumns(
	actions: EnvioActions,
): ColumnDef<Envio>[] {
	return [
		{ accessorKey: "serviceTitle", header: "Serviço" },
		{
			accessorKey: "userName",
			header: "Solicitante",
			cell: ({ row }) => (
				<div className="max-w-40 truncate" title={row.original.userName}>
					{row.original.userName}
				</div>
			),
		},
		{
			accessorKey: "quantity",
			header: () => <div className="text-center">Qtd. clientes</div>,
			cell: ({ row }) => (
				<div className="flex flex-col items-center space-y-1">
					<div className="text-center font-medium">{row.original.quantity}</div>
				</div>
			),
		},
		{
			accessorKey: "totalPriceInCents",
			header: () => <div className="text-center">Valor total</div>,
			cell: ({ row }) => (
				<div className="flex flex-col items-center space-y-1">
					{formatCurrency(row.original.totalPriceInCents)}
				</div>
			),
		},
		{
			id: "acao",
			header: () => <div className="text-center">Ação</div>,
			cell: ({ row }) => {
				const { acaoId, acaoNome } = row.original;
				if (!acaoId || !acaoNome) {
					return (
						<div className="flex flex-col items-center space-y-1">
							<span className="text-muted-foreground">—</span>
						</div>
					);
				}
				return (
					<div className="flex flex-col items-center space-y-1">
						<Link
							to="/gerenciar-acoes/$acaoId"
							params={{ acaoId }}
							search={DEFAULT_ACAO_DETAIL_SEARCH}
							className="underline hover:text-primary transition-colors"
						>
							{acaoNome}
						</Link>
					</div>
				);
			},
		},
		{
			id: "payment",
			header: () => <div className="text-center">Pagamento</div>,
			cell: ({ row }) => {
				const envio = row.original;
				const isOnSuccess = envio.paymentMode === "on_success";
				return (
					<div className="flex flex-col items-center space-y-1">
						<Badge
							variant="outline"
							className={
								envio.paid
									? PAYMENT_STATUS_BADGE_CLASSNAME.confirmed
									: PAYMENT_STATUS_BADGE_CLASSNAME[envio.paymentStatus]
							}
						>
							{envio.paid
								? "Pago"
								: (PAYMENT_STATUS_LABEL[envio.paymentStatus] ??
									envio.paymentStatus)}
						</Badge>
						{isOnSuccess && (
							<Badge
								variant="outline"
								className="border-violet-200/60 bg-violet-50/50 text-violet-700 dark:border-violet-900/30 dark:bg-violet-950/20 dark:text-violet-400"
							>
								No êxito
							</Badge>
						)}
					</div>
				);
			},
		},
		{
			accessorKey: "status",
			header: () => <div className="text-center">Status</div>,
			cell: ({ row }) => {
				const status = row.original.status;
				return (
					<div className="flex flex-col items-center space-y-1">
						<Badge variant="outline" className={STATUS_BADGE_CLASSNAME[status]}>
							{STATUS_LABEL[status] ?? status}
						</Badge>
					</div>
				);
			},
		},
		{
			accessorKey: "createdAt",
			header: "Criado em",
			cell: ({ row }) => row.original.createdAt.toLocaleDateString("pt-BR"),
		},
		{
			id: "actions",
			header: "",
			cell: ({ row }) => (
				<div className="flex justify-end">
					<EnvioRowActions envio={row.original} actions={actions} />
				</div>
			),
		},
	];
}
