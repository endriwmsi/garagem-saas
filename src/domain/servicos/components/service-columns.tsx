import type { ColumnDef } from "@tanstack/react-table";
import { GripVertical } from "lucide-react";
import { useContext } from "react";
import type { schema } from "#/core/db";
import { Badge } from "#/shared/components/ui/badge";
import { formatCentsToBRL } from "#/shared/components/ui/currency-input";
import {
	SERVICE_RECORRENTE_BADGE_CLASSES,
	SERVICE_STATUS_BADGE_CLASSES,
} from "../lib/service-badges";
import { ServiceRowActions } from "./service-row-actions";
import { DragHandleContext } from "./sortable-service-table";

export type Service = typeof schema.services.$inferSelect;

function DragHandleCell() {
	const context = useContext(DragHandleContext);
	return (
		<button
			type="button"
			{...context?.attributes}
			{...context?.listeners}
			className="flex cursor-grab touch-none items-center text-muted-foreground hover:text-foreground active:cursor-grabbing"
			aria-label="Arrastar para reordenar"
		>
			<GripVertical className="size-4" />
		</button>
	);
}

export function getServiceColumns(
	onDelete: (id: string) => void,
): ColumnDef<Service>[] {
	return [
		{
			id: "drag",
			header: "",
			cell: () => <DragHandleCell />,
			size: 32,
		},
		{
			accessorKey: "title",
			header: "Serviço",
			cell: ({ row }) => (
				<div className="flex flex-col">
					<span className="font-medium">{row.original.title}</span>
					<span className="text-xs text-muted-foreground">
						/{row.original.slug}
					</span>
				</div>
			),
		},
		{
			id: "category",
			header: () => <div className="text-center">Categoria</div>,
			cell: ({ row }) => (
				<div className="flex flex-col items-center gap-1">
					<span className="text-muted-foreground">
						{row.original.category ?? "—"}
					</span>
					{row.original.isRecorrente && (
						<Badge className={SERVICE_RECORRENTE_BADGE_CLASSES}>
							a cada {row.original.intervaloDiasRecomendado} dias
						</Badge>
					)}
				</div>
			),
		},
		{
			id: "price",
			header: () => <div className="text-right">Preço</div>,
			cell: ({ row }) => (
				<div className="text-right">
					{formatCentsToBRL(row.original.basePriceInCents)}
				</div>
			),
		},
		{
			id: "estimatedMinutes",
			header: () => <div className="text-right">Tempo estimado</div>,
			cell: ({ row }) => (
				<div className="text-right text-muted-foreground">
					{row.original.estimatedMinutes
						? `${row.original.estimatedMinutes} min`
						: "—"}
				</div>
			),
		},
		{
			id: "status",
			header: () => <div className="text-center">Status</div>,
			cell: ({ row }) => (
				<div className="text-center text-muted-foreground">
					<Badge
						className={
							row.original.isActive
								? SERVICE_STATUS_BADGE_CLASSES.active
								: SERVICE_STATUS_BADGE_CLASSES.inactive
						}
					>
						{row.original.isActive ? "Ativo" : "Inativo"}
					</Badge>
				</div>
			),
		},
		{
			id: "actions",
			header: () => <div className="text-right">Ações</div>,
			cell: ({ row }) => (
				<ServiceRowActions service={row.original} onDelete={onDelete} />
			),
		},
	];
}
