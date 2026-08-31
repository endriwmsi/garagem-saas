import { useDroppable } from "@dnd-kit/core";
import {
	SortableContext,
	verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Link } from "@tanstack/react-router";
import { Inbox, Plus } from "lucide-react";
import type { schema } from "#/core/db";
import type { OrdemServicoListItem } from "#/domain/ordens-servico/components/ordem-servico-columns";
import { cn } from "#/shared/lib/utils";
import { KanbanCard } from "./kanban-card";

type Estagio = typeof schema.estagioFunil.$inferSelect;

type KanbanColumnProps = {
	estagio: Estagio;
	ordensServico: OrdemServicoListItem[];
};

const STAGE_COLOR_PALETTE = [
	"bg-blue-500",
	"bg-violet-500",
	"bg-amber-500",
	"bg-emerald-500",
	"bg-rose-500",
	"bg-cyan-500",
];

function stageColor(id: string) {
	let hash = 0;
	for (let i = 0; i < id.length; i++)
		hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
	return STAGE_COLOR_PALETTE[hash % STAGE_COLOR_PALETTE.length];
}

export function KanbanColumn({ estagio, ordensServico }: KanbanColumnProps) {
	// `resizeObserverConfig` desligado: o ref do droppable é o próprio container
	// com `overflow-y-auto` — seu scrollHeight muda a cada card entrando/saindo
	// durante o drag, o que dispara o ResizeObserver interno do dnd-kit, que
	// remede o rect, que pode mover o card sob o cursor, que dispara resize de
	// novo — loop síncrono de setState ("Maximum update depth exceeded"). Não
	// precisamos remedir por resize aqui: a coluna tem largura fixa (`w-72`) e
	// o collision detection já roda a cada frame de drag via `onDragOver`.
	const { setNodeRef, isOver } = useDroppable({
		id: estagio.id,
		resizeObserverConfig: { disabled: true },
	});

	return (
		<div className="flex h-full w-72 shrink-0 flex-col gap-3 rounded-lg border bg-muted/50 p-3 dark:bg-white/4">
			<div className="flex shrink-0 items-center gap-2">
				<div className={cn("w-1 h-5 rounded-full", stageColor(estagio.id))} />
				<span className="text-sm font-semibold">{estagio.nome}</span>
				<span className="ml-auto flex size-5 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground">
					{ordensServico.length}
				</span>
			</div>
			<div
				ref={setNodeRef}
				className={cn(
					"thin-scrollbar flex min-h-16 flex-1 flex-col gap-2 overflow-y-auto rounded-md pr-1 transition-colors",
					isOver && "bg-muted/60",
				)}
			>
				<SortableContext
					items={ordensServico.map((os) => os.id)}
					strategy={verticalListSortingStrategy}
				>
					{ordensServico.map((os) => (
						<KanbanCard key={os.id} ordemServico={os} />
					))}
				</SortableContext>
				{ordensServico.length === 0 && (
					<div className="flex flex-1 flex-col items-center justify-center gap-1.5 rounded-md border border-dashed py-6 text-center">
						<Inbox className="size-5 text-muted-foreground/50" />
						<p className="text-xs text-muted-foreground">
							Nenhuma OS neste estágio
						</p>
					</div>
				)}
			</div>
			<Link
				to="/gerenciar-ordens-servico/novo"
				className="flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
			>
				<Plus className="size-3.5" />
				Nova OS
			</Link>
		</div>
	);
}
