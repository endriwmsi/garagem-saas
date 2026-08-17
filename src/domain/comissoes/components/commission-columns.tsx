import type { ColumnDef } from "@tanstack/react-table";
import { MoreHorizontal } from "lucide-react";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "#/shared/components/ui/dropdown-menu";
import { formatCentsToBRL } from "#/shared/lib/utils";
import type { listCommissions } from "../server/list-commissions";

export type Commission = Awaited<
	ReturnType<typeof listCommissions>
>["commissions"][number];

const STATUS_LABEL: Record<Commission["status"], string> = {
	pending: "Aguardando",
	available: "Disponível",
	paid: "Pago",
	expired: "Expirado",
	cancelled: "Cancelado",
};

const STATUS_BADGE_CLASSNAME: Record<Commission["status"], string | undefined> =
	{
		pending:
			"border-amber-200/60 bg-amber-50/50 text-amber-700 dark:border-amber-900/30 dark:bg-amber-950/20 dark:text-amber-400",
		available:
			"border-blue-200/60 bg-blue-50/50 text-blue-700 dark:border-blue-900/30 dark:bg-blue-950/20 dark:text-blue-400",
		paid: "border-emerald-200/60 bg-emerald-50/50 text-emerald-700 dark:border-emerald-900/30 dark:bg-emerald-950/20 dark:text-emerald-400",
		expired:
			"border-red-200/60 bg-red-50/50 text-red-700 dark:border-red-900/30 dark:bg-red-950/20 dark:text-red-400",
		cancelled: undefined,
	};

const STATUS_TEXT_CLASSNAME: Record<Commission["status"], string> = {
	pending: "text-amber-700 dark:text-amber-400",
	available: "text-blue-700 dark:text-blue-400",
	paid: "text-green-700 dark:text-green-400",
	expired: "text-red-700 dark:text-red-400",
	cancelled: "text-muted-foreground",
};

const STATUS_ACTION_LABEL: Record<Commission["status"], string> = {
	pending: "Marcar como aguardando",
	available: "Marcar como disponível",
	paid: "Marcar como pago",
	expired: "Marcar como expirado",
	cancelled: "Cancelar comissão",
};

const STATUS_ORDER: Commission["status"][] = [
	"pending",
	"available",
	"paid",
	"expired",
	"cancelled",
];

type CommissionActions = {
	onChangeStatus: (id: string, status: Commission["status"]) => Promise<void>;
	isPending: (id: string) => boolean;
};

export function getCommissionColumns(
	actions: CommissionActions,
): ColumnDef<Commission>[] {
	return [
		{ accessorKey: "beneficiaryName", header: "Beneficiário" },
		{ accessorKey: "payerName", header: "Pagador" },
		{
			accessorKey: "amountInCents",
			header: () => <div className="text-center">Valor da comissão</div>,
			cell: ({ row }) => {
				const status = row.original.status;
				return (
					<div
						className={`text-center font-medium ${STATUS_TEXT_CLASSNAME[status]}`}
					>
						{formatCentsToBRL(row.original.amountInCents)}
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
					<div className="flex flex-col items-center space-y-1">
						<Badge
							variant={status === "cancelled" ? "destructive" : "outline"}
							className={STATUS_BADGE_CLASSNAME[status]}
						>
							{STATUS_LABEL[status]}
						</Badge>
					</div>
				);
			},
		},
		{
			accessorKey: "availableAt",
			header: "Disponível em",
			cell: ({ row }) => row.original.availableAt.toLocaleDateString("pt-BR"),
		},
		{
			accessorKey: "createdAt",
			header: "Criado em",
			cell: ({ row }) => row.original.createdAt.toLocaleDateString("pt-BR"),
		},
		{
			id: "actions",
			header: "",
			cell: ({ row }) => {
				const commission = row.original;
				const targets = STATUS_ORDER.filter(
					(status) => status !== commission.status,
				);
				return (
					<div className="flex justify-end">
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									variant="ghost"
									size="icon"
									className="size-8"
									disabled={actions.isPending(commission.id)}
								>
									<MoreHorizontal className="size-4" />
									<span className="sr-only">Ações</span>
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								{targets.map((status) => (
									<DropdownMenuItem
										key={status}
										onClick={() =>
											actions.onChangeStatus(commission.id, status)
										}
									>
										{STATUS_ACTION_LABEL[status]}
									</DropdownMenuItem>
								))}
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
				);
			},
		},
	];
}
