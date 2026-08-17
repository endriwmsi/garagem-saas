import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import { extractYoutubeId, getYoutubeThumbnailUrl } from "../lib/youtube";
import type { AulaRow } from "../types/aula";

type AulaActions = {
	onEdit: (id: string) => void;
	onDelete: (id: string) => void;
};

export function getAulaColumns(actions: AulaActions): ColumnDef<AulaRow>[] {
	return [
		{
			id: "thumb",
			header: "",
			cell: ({ row }) => {
				const videoId = extractYoutubeId(row.original.youtubeUrl);
				return videoId ? (
					<img
						src={getYoutubeThumbnailUrl(videoId)}
						alt=""
						className="h-10 w-16 rounded object-cover"
					/>
				) : (
					<div className="h-10 w-16 rounded bg-muted" />
				);
			},
		},
		{
			accessorKey: "title",
			header: "Título",
			cell: ({ row }) => (
				<span className="font-medium">{row.original.title}</span>
			),
		},
		{
			accessorKey: "order",
			header: "Ordem",
		},
		{
			id: "active",
			header: "Status",
			cell: ({ row }) => (
				<Badge variant={row.original.active ? "secondary" : "outline"}>
					{row.original.active ? "Ativo" : "Inativo"}
				</Badge>
			),
		},
		{
			id: "visibility",
			header: "Visibilidade",
			cell: ({ row }) => (
				<Badge variant={row.original.seatOnly ? "outline" : "secondary"}>
					{row.original.seatOnly ? "Só admins" : "Todos"}
				</Badge>
			),
		},
		{
			id: "actions",
			header: "",
			cell: ({ row }) => (
				<div className="flex justify-end gap-2">
					<Button
						variant="ghost"
						size="sm"
						onClick={() => actions.onEdit(row.original.id)}
					>
						Editar
					</Button>
					<Button
						variant="ghost"
						size="sm"
						onClick={() => actions.onDelete(row.original.id)}
					>
						Excluir
					</Button>
				</div>
			),
		},
	];
}
