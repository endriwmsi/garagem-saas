import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "#/shared/components/ui/badge";
import { formatCentsToBRL } from "#/shared/components/ui/currency-input";
import { PecaRowActions } from "./peca-row-actions";

export type PecaListItem = {
	id: string;
	nome: string;
	codigo: string | null;
	categoria: string | null;
	precoCustoCentavos: number;
	precoVendaCentavos: number;
	isActive: boolean;
	saldo: number;
};

export function getPecaColumns(
	onDelete: (id: string) => void,
): ColumnDef<PecaListItem>[] {
	return [
		{
			accessorKey: "nome",
			header: "Peça",
			cell: ({ row }) => (
				<div className="flex flex-col">
					<span className="font-medium">{row.original.nome}</span>
					{row.original.codigo && (
						<span className="text-xs text-muted-foreground">
							{row.original.codigo}
						</span>
					)}
				</div>
			),
		},
		{
			id: "categoria",
			header: "Categoria",
			cell: ({ row }) => row.original.categoria ?? "—",
		},
		{
			id: "precoVenda",
			header: () => <div className="text-right">Preço de venda</div>,
			cell: ({ row }) => (
				<div className="text-right font-medium">
					{formatCentsToBRL(row.original.precoVendaCentavos)}
				</div>
			),
		},
		{
			id: "saldo",
			header: () => <div className="text-center">Saldo</div>,
			cell: ({ row }) => (
				<div className="text-center">
					<Badge variant={row.original.saldo > 0 ? "outline" : "destructive"}>
						{row.original.saldo}
					</Badge>
				</div>
			),
		},
		{
			id: "status",
			header: () => <div className="text-center">Status</div>,
			cell: ({ row }) => (
				<div className="text-center">
					<Badge variant={row.original.isActive ? "outline" : "secondary"}>
						{row.original.isActive ? "Ativa" : "Inativa"}
					</Badge>
				</div>
			),
		},
		{
			id: "actions",
			header: () => <div className="text-right">Ações</div>,
			cell: ({ row }) => (
				<PecaRowActions peca={row.original} onDelete={onDelete} />
			),
		},
	];
}
