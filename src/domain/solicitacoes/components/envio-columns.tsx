import { Link } from "@tanstack/react-router";
import type { ColumnDef } from "@tanstack/react-table";
import { Eye } from "lucide-react";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import { Checkbox } from "#/shared/components/ui/checkbox";
import { cn } from "#/shared/lib/utils";
import {
	PAYMENT_STATUS_BADGE_CLASSNAME,
	STATUS_BADGE_CLASSNAME,
} from "../lib/solicitacoes";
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

const selectColumn: ColumnDef<Envio> = {
	id: "select",
	header: ({ table }) => (
		<Checkbox
			checked={
				table.getIsAllPageRowsSelected() ||
				(table.getIsSomePageRowsSelected() && "indeterminate")
			}
			onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
			aria-label="Selecionar todas"
		/>
	),
	cell: ({ row }) =>
		row.getCanSelect() ? (
			<Checkbox
				checked={row.getIsSelected()}
				onCheckedChange={(value) => row.toggleSelected(!!value)}
				aria-label="Selecionar solicitação"
			/>
		) : null,
};

const baseColumns: ColumnDef<Envio>[] = [
	{
		accessorKey: "serviceTitle",
		header: "Serviço",
	},
	{
		accessorKey: "userName",
		header: "Solicitante",
	},
	{
		accessorKey: "quantity",
		header: () => <div className="text-center">Qtd.</div>,
		cell: ({ row }) => (
			<div className="text-center">{row.original.quantity}</div>
		),
	},
	{
		accessorKey: "totalPriceInCents",
		header: () => <div className="text-center">Total</div>,
		cell: ({ row }) => (
			<div className="text-center">
				{formatCurrency(row.original.totalPriceInCents)}
			</div>
		),
	},
	{
		id: "payment",
		header: () => <div className="text-center">Pagamento</div>,
		cell: ({ row }) => {
			const envio = row.original;
			if (envio.paid) {
				return (
					<div className="flex flex-col items-center space-y-1">
						<Badge
							variant="outline"
							className={cn(
								"rounded-md",
								PAYMENT_STATUS_BADGE_CLASSNAME.confirmed,
							)}
						>
							Pago
						</Badge>
					</div>
				);
			}
			return (
				<div className="flex flex-col items-center space-y-1">
					<Badge
						variant="outline"
						className={cn(
							"rounded-md",
							PAYMENT_STATUS_BADGE_CLASSNAME[envio.paymentStatus],
						)}
					>
						{PAYMENT_STATUS_LABEL[envio.paymentStatus] ?? envio.paymentStatus}
					</Badge>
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
					<Badge
						variant="outline"
						className={cn("rounded-md", STATUS_BADGE_CLASSNAME[status])}
					>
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
			<div className="text-right">
				<Button variant="outline" size="icon" className="size-8" asChild>
					<Link
						to="/solicitacoes/$solicitacaoId"
						params={{ solicitacaoId: row.original.id }}
					>
						<Eye className="size-4 text-blue-600 dark:text-blue-400" />
						<span className="sr-only">Ver</span>
					</Link>
				</Button>
			</div>
		),
	},
];

// `withSelection` só faz sentido pro member selecionar o que vai pagar —
// solicitações já pagas não são selecionáveis (`getCanSelect` acima).
export function getEnvioColumns({
	withSelection,
}: {
	withSelection: boolean;
}): ColumnDef<Envio>[] {
	return withSelection ? [selectColumn, ...baseColumns] : baseColumns;
}

// Versão compacta pro card de dashboard — sem "Solicitante" (é sempre o
// próprio usuário).
export function getCompactEnvioColumns(): ColumnDef<Envio>[] {
	return baseColumns.filter(
		(column) => !("accessorKey" in column && column.accessorKey === "userName"),
	);
}
