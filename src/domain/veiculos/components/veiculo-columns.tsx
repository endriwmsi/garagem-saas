import { Link } from "@tanstack/react-router";
import type { ColumnDef } from "@tanstack/react-table";
import { VeiculoRowActions } from "./veiculo-row-actions";

export type VeiculoListItem = {
	id: string;
	clienteId: string;
	clienteNome: string;
	placa: string;
	modelo: string;
	marca: string | null;
	ano: number | null;
	km: number | null;
	createdAt: Date;
};

export function getVeiculoColumns(
	onDelete: (id: string) => void,
): ColumnDef<VeiculoListItem>[] {
	return [
		{
			accessorKey: "placa",
			header: "Placa",
			cell: ({ row }) => (
				<span className="font-medium">{row.original.placa}</span>
			),
		},
		{
			id: "modelo",
			header: "Modelo",
			cell: ({ row }) => (
				<span>
					{row.original.modelo}
					{row.original.marca ? ` (${row.original.marca})` : ""}
				</span>
			),
		},
		{
			id: "cliente",
			header: "Cliente",
			cell: ({ row }) => (
				<Link
					to="/gerenciar-clientes/$clienteId"
					params={{ clienteId: row.original.clienteId }}
					className="hover:underline"
				>
					{row.original.clienteNome}
				</Link>
			),
		},
		{
			id: "ano",
			header: () => <div className="text-center">Ano</div>,
			cell: ({ row }) => (
				<div className="text-center text-muted-foreground">
					{row.original.ano ?? "—"}
				</div>
			),
		},
		{
			id: "km",
			header: () => <div className="text-right">Km</div>,
			cell: ({ row }) => (
				<div className="text-right text-muted-foreground">
					{row.original.km != null
						? row.original.km.toLocaleString("pt-BR")
						: "—"}
				</div>
			),
		},
		{
			id: "actions",
			header: () => <div className="text-right">Ações</div>,
			cell: ({ row }) => (
				<VeiculoRowActions veiculo={row.original} onDelete={onDelete} />
			),
		},
	];
}
