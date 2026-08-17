import { Link } from "@tanstack/react-router";
import type { ColumnDef } from "@tanstack/react-table";
import {
	ENVIOS_BADGE_CLASSES,
	ORGAO_STATUS_BADGE_CLASSES,
	ORGAO_STATUS_LABEL,
	type OrgaoStatus,
	VISIBILITY_BADGE_CLASSES,
} from "#/domain/acoes/lib/acao-badges";
import { DEFAULT_ACAO_DETAIL_SEARCH } from "#/domain/fichas/lib/default-acao-detail-search";
import { Badge } from "#/shared/components/ui/badge";
import type { AcaoRow } from "../types/acao";
import { AcaoRowActions } from "./acao-row-actions";

export const ORGAOS = [
	{ key: "statusSpc", label: "SPC" },
	{ key: "statusBoaVista", label: "Boa Vista" },
	{ key: "statusSerasa", label: "Serasa" },
	{ key: "statusCenprotNacional", label: "Cenprot Nacional" },
	{ key: "statusCenprotSp", label: "Cenprot SP" },
] as const;

type AcaoActions = {
	onEdit: (id: string) => void;
	onDelete: (id: string) => void;
};

export function getAcaoColumns(actions: AcaoActions): ColumnDef<AcaoRow>[] {
	return [
		{
			accessorKey: "nome",
			header: "Nome",
			cell: ({ row }) => (
				<Link
					to="/gerenciar-acoes/$acaoId"
					params={{ acaoId: row.original.id }}
					search={DEFAULT_ACAO_DETAIL_SEARCH}
					className="font-medium hover:underline"
				>
					{row.original.nome}
				</Link>
			),
		},
		{
			id: "visivel",
			header: () => <div className="text-center">Visibilidade</div>,
			cell: ({ row }) => (
				<div className="text-center text-muted-foreground">
					<Badge
						className={
							row.original.visivel
								? VISIBILITY_BADGE_CLASSES.visible
								: VISIBILITY_BADGE_CLASSES.hidden
						}
					>
						{row.original.visivel ? "Visível" : "Oculta"}
					</Badge>
				</div>
			),
		},
		{
			id: "permiteEnvios",
			header: () => <div className="text-center">Envios</div>,
			cell: ({ row }) => (
				<div className="text-center text-muted-foreground">
					<Badge
						className={
							row.original.permiteEnvios
								? ENVIOS_BADGE_CLASSES.allowed
								: ENVIOS_BADGE_CLASSES.blocked
						}
					>
						{row.original.permiteEnvios ? "Permitidos" : "Bloqueados"}
					</Badge>
				</div>
			),
		},
		{
			id: "orgaos",
			header: "Órgãos",
			cell: ({ row }) => (
				<div className="flex flex-wrap gap-1">
					{ORGAOS.map((orgao) => {
						const status = row.original[orgao.key] as OrgaoStatus;
						return (
							<Badge
								key={orgao.key}
								className={ORGAO_STATUS_BADGE_CLASSES[status]}
							>
								{orgao.label}: {ORGAO_STATUS_LABEL[status]}
							</Badge>
						);
					})}
				</div>
			),
		},
		{
			id: "actions",
			header: () => <div className="text-right">Ações</div>,
			cell: ({ row }) => (
				<AcaoRowActions
					acao={row.original}
					onEdit={actions.onEdit}
					onDelete={actions.onDelete}
				/>
			),
		},
	];
}
