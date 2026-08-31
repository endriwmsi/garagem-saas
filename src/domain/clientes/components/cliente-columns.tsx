import type { ColumnDef } from "@tanstack/react-table";
import type { schema } from "#/core/db";
import { ClienteRowActions } from "./cliente-row-actions";

export type Cliente = typeof schema.cliente.$inferSelect;

export function getClienteColumns(
	onDelete: (id: string) => void,
): ColumnDef<Cliente>[] {
	return [
		{
			accessorKey: "nome",
			header: "Nome",
			cell: ({ row }) => (
				<span className="font-medium">{row.original.nome}</span>
			),
		},
		{
			id: "contato",
			header: "Contato",
			cell: ({ row }) => (
				<div className="flex flex-col text-sm">
					<span>{row.original.telefone ?? "—"}</span>
					<span className="text-xs text-muted-foreground">
						{row.original.email ?? "—"}
					</span>
				</div>
			),
		},
		{
			id: "documento",
			header: "Documento",
			cell: ({ row }) => row.original.documento ?? "—",
		},
		{
			id: "dataNascimento",
			header: "Nascimento",
			cell: ({ row }) =>
				row.original.dataNascimento
					? new Date(row.original.dataNascimento).toLocaleDateString("pt-BR")
					: "—",
		},
		{
			id: "actions",
			header: () => <div className="text-right">Ações</div>,
			cell: ({ row }) => (
				<ClienteRowActions cliente={row.original} onDelete={onDelete} />
			),
		},
	];
}
