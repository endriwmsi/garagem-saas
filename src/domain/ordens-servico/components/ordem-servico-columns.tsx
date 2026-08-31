import { Link } from "@tanstack/react-router";
import type { ColumnDef } from "@tanstack/react-table";
import { formatCentsToBRL } from "#/shared/components/ui/currency-input";

export type OrdemServicoListItem = {
	id: string;
	clienteNome: string;
	veiculoPlaca: string;
	veiculoModelo: string;
	estagioId: string;
	estagioNome: string;
	estagioCor: string;
	valorTotalCentavos: number;
	createdAt: Date;
	tags: string[];
	mecanicoNome: string | null;
};

export const ordemServicoColumns: ColumnDef<OrdemServicoListItem>[] = [
	{
		id: "veiculo",
		header: "Veículo",
		cell: ({ row }) => (
			<Link
				to="/gerenciar-ordens-servico/$ordemServicoId"
				params={{ ordemServicoId: row.original.id }}
				className="flex flex-col hover:underline"
			>
				<span className="font-medium">{row.original.veiculoPlaca}</span>
				<span className="text-xs text-muted-foreground">
					{row.original.veiculoModelo}
				</span>
			</Link>
		),
	},
	{
		id: "cliente",
		header: "Cliente",
		cell: ({ row }) => row.original.clienteNome,
	},
	{
		id: "estagio",
		header: "Estágio",
		cell: ({ row }) => (
			<span
				className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium"
				style={{
					borderColor: row.original.estagioCor,
					color: row.original.estagioCor,
				}}
			>
				<span
					className="size-1.5 rounded-full"
					style={{ backgroundColor: row.original.estagioCor }}
				/>
				{row.original.estagioNome}
			</span>
		),
	},
	{
		id: "valorTotal",
		header: () => <div className="text-right">Valor total</div>,
		cell: ({ row }) => (
			<div className="text-right font-medium">
				{formatCentsToBRL(row.original.valorTotalCentavos)}
			</div>
		),
	},
	{
		id: "createdAt",
		header: () => <div className="text-right">Entrada</div>,
		cell: ({ row }) => (
			<div className="text-right text-muted-foreground">
				{row.original.createdAt.toLocaleDateString("pt-BR")}
			</div>
		),
	},
];
