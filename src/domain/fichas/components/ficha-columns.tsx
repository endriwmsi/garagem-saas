import { Link } from "@tanstack/react-router";
import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "#/shared/components/ui/badge";
import { Checkbox } from "#/shared/components/ui/checkbox";
import { formatDocumento } from "#/shared/lib/utils";
import { DEFAULT_ACAO_DETAIL_SEARCH } from "../lib/default-acao-detail-search";
import type { listFichas } from "../server/list-fichas";
import { FichaRowActions } from "./ficha-row-actions";

export type Ficha = Awaited<ReturnType<typeof listFichas>>["fichas"][number];

function formatCurrency(cents: number) {
	return (cents / 100).toLocaleString("pt-BR", {
		style: "currency",
		currency: "BRL",
	});
}

export const CUSTOMER_STATUS_LABEL: Record<string, string> = {
	aguardando: "Aguardando",
	em_analise: "Em análise",
	aprovado: "Aprovado",
	reprovado: "Reprovado",
	baixas_iniciadas: "Baixas iniciadas",
	baixas_completas: "Baixas completas",
	baixas_negadas: "Baixas negadas",
	entrar_em_contato: "Entrar em contato",
};

const PAYMENT_STATUS_LABEL: Record<string, string> = {
	pending: "Pendente",
	confirmed: "Confirmado",
	overdue: "Atrasado",
	refunded: "Reembolsado",
	failed: "Falhou",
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

const CUSTOMER_STATUS_BADGE_CLASSNAME: Record<string, string> = {
	aguardando:
		"border-amber-200/60 bg-amber-50/50 text-amber-700 dark:border-amber-900/30 dark:bg-amber-950/20 dark:text-amber-400",
	em_analise:
		"border-violet-200/60 bg-violet-50/50 text-violet-700 dark:border-violet-900/30 dark:bg-violet-950/20 dark:text-violet-400",
	aprovado:
		"border-emerald-200/60 bg-emerald-50/50 text-emerald-700 dark:border-emerald-900/30 dark:bg-emerald-950/20 dark:text-emerald-400",
	reprovado:
		"border-red-200/60 bg-red-50/50 text-red-700 dark:border-red-900/30 dark:bg-red-950/20 dark:text-red-400",
	baixas_iniciadas:
		"border-sky-200/60 bg-sky-50/50 text-sky-700 dark:border-sky-900/30 dark:bg-sky-950/20 dark:text-sky-400",
	baixas_completas:
		"border-emerald-200/60 bg-emerald-50/50 text-emerald-700 dark:border-emerald-900/30 dark:bg-emerald-950/20 dark:text-emerald-400",
	baixas_negadas:
		"border-red-200/60 bg-red-50/50 text-red-700 dark:border-red-900/30 dark:bg-red-950/20 dark:text-red-400",
	entrar_em_contato:
		"border-blue-200/60 bg-blue-50/50 text-blue-700 dark:border-blue-900/30 dark:bg-blue-950/20 dark:text-blue-400",
};

export type FichaActions = {
	onChangeStatus: (customerId: string, status: string) => void;
};

export function getFichaColumns(actions: FichaActions): ColumnDef<Ficha>[] {
	return [
		{
			id: "select",
			header: ({ table }) => (
				<Checkbox
					checked={
						table.getIsAllPageRowsSelected() ||
						(table.getIsSomePageRowsSelected() && "indeterminate")
					}
					onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
					aria-label="Selecionar todos"
				/>
			),
			cell: ({ row }) => (
				<Checkbox
					checked={row.getIsSelected()}
					onCheckedChange={(value) => row.toggleSelected(!!value)}
					aria-label="Selecionar cliente"
				/>
			),
		},
		{
			accessorKey: "nome",
			header: "Nome",
			cell: ({ row }) => row.original.nome ?? "—",
		},
		{
			accessorKey: "documento",
			header: "Documento",
			cell: ({ row }) =>
				row.original.documento ? formatDocumento(row.original.documento) : "—",
		},
		{
			accessorKey: "serviceTitle",
			header: "Serviço",
			cell: ({ row }) => (
				<div className="max-w-40 truncate" title={row.original.serviceTitle}>
					{row.original.serviceTitle}
				</div>
			),
		},
		{
			accessorKey: "partnerName",
			header: "Parceiro",
			cell: ({ row }) => (
				<div className="max-w-40 truncate" title={row.original.partnerName}>
					{row.original.partnerName}
				</div>
			),
		},
		{
			id: "acao",
			header: () => <div className="text-center">Ação</div>,
			cell: ({ row }) => {
				const ficha = row.original;
				if (!ficha.acaoId || !ficha.acaoNome) {
					return <div className="text-center text-muted-foreground">—</div>;
				}
				return (
					<div className="text-center">
						<Link
							to="/gerenciar-acoes/$acaoId"
							params={{ acaoId: ficha.acaoId }}
							search={DEFAULT_ACAO_DETAIL_SEARCH}
							className="underline hover:text-primary transition-colors"
						>
							{ficha.acaoNome}
						</Link>
					</div>
				);
			},
		},
		{
			id: "status",
			header: () => <div className="text-center">Status</div>,
			cell: ({ row }) => {
				const status = row.original.status;
				return (
					<div className="flex justify-center">
						<Badge
							variant="outline"
							className={CUSTOMER_STATUS_BADGE_CLASSNAME[status]}
						>
							{CUSTOMER_STATUS_LABEL[status] ?? status}
						</Badge>
					</div>
				);
			},
		},
		{
			id: "unitPrice",
			header: () => <div className="text-center">Valor pago</div>,
			cell: ({ row }) => (
				<div className="text-center">
					{formatCurrency(row.original.unitPriceInCents)}
				</div>
			),
		},
		{
			id: "paymentStatus",
			header: () => <div className="text-center">Pagamento</div>,
			cell: ({ row }) => {
				const ficha = row.original;
				const isOnSuccess = ficha.paymentMode === "on_success";
				return (
					<div className="flex flex-col items-center space-y-1">
						<Badge
							variant="outline"
							className={PAYMENT_STATUS_BADGE_CLASSNAME[ficha.paymentStatus]}
						>
							{PAYMENT_STATUS_LABEL[ficha.paymentStatus] ?? ficha.paymentStatus}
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
			id: "extracted",
			header: () => <div className="text-center">Extraído</div>,
			cell: ({ row }) => {
				const ficha = row.original;
				if (!ficha.extracted) {
					return <div className="text-center text-muted-foreground">—</div>;
				}
				return (
					<div className="flex flex-col items-center space-y-0.5">
						<Badge
							variant="secondary"
							className="border-blue-200/60 bg-blue-50/50 text-blue-700 dark:border-blue-900/30 dark:bg-blue-950/20 dark:text-blue-400"
						>
							Sim
						</Badge>
						{ficha.extractedAt && (
							<p className="text-xs text-muted-foreground">
								{ficha.extractedAt.toLocaleDateString("pt-BR")}
							</p>
						)}
					</div>
				);
			},
		},
		{
			accessorKey: "createdAt",
			header: "Cadastro",
			cell: ({ row }) => row.original.createdAt.toLocaleDateString("pt-BR"),
		},
		{
			id: "actions",
			header: () => <div className="text-center">Ações</div>,
			cell: ({ row }) => (
				<div className="flex items-center justify-center">
					<FichaRowActions
						ficha={row.original}
						onChangeStatus={actions.onChangeStatus}
					/>
				</div>
			),
		},
	];
}
