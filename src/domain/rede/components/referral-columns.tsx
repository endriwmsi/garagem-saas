import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "#/shared/components/ui/badge";
import type { NetworkReferral } from "../types/rede";

export const referralColumns: ColumnDef<NetworkReferral>[] = [
	{
		accessorKey: "name",
		header: "Nome",
	},
	{
		accessorKey: "email",
		header: "E-mail",
	},
	{
		accessorKey: "level",
		header: "Nível",
		cell: ({ row }) => `${row.original.level}º nível`,
	},
	{
		id: "status",
		header: "Status",
		cell: ({ row }) => {
			const referral = row.original;
			if (referral.banned) return <Badge variant="destructive">Banido</Badge>;
			if (!referral.approved) return <Badge variant="outline">Pendente</Badge>;
			return <Badge variant="secondary">Ativo</Badge>;
		},
	},
	{
		accessorKey: "createdAt",
		header: "Indicado em",
		cell: ({ row }) => row.original.createdAt.toLocaleDateString("pt-BR"),
	},
];
