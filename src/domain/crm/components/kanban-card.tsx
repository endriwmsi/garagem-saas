import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Link } from "@tanstack/react-router";
import { Clock, Wrench } from "lucide-react";
import type { OrdemServicoListItem } from "#/domain/ordens-servico/components/ordem-servico-columns";
import { formatCentsToBRL } from "#/shared/components/ui/currency-input";
import { cn } from "#/shared/lib/utils";

const TAG_PALETTE = [
	"bg-blue-500/10 text-blue-600 dark:text-blue-400",
	"bg-violet-500/10 text-violet-600 dark:text-violet-400",
	"bg-amber-500/10 text-amber-600 dark:text-amber-400",
	"bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
	"bg-rose-500/10 text-rose-600 dark:text-rose-400",
	"bg-cyan-500/10 text-cyan-600 dark:text-cyan-400",
];

function tagColor(tag: string) {
	let hash = 0;
	for (let i = 0; i < tag.length; i++)
		hash = (hash * 31 + tag.charCodeAt(i)) >>> 0;
	return TAG_PALETTE[hash % TAG_PALETTE.length];
}

function formatCardDate(date: Date) {
	return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

type KanbanCardProps = {
	ordemServico: OrdemServicoListItem;
	dragging?: boolean;
};

export function KanbanCard({ ordemServico, dragging }: KanbanCardProps) {
	const {
		attributes,
		listeners,
		setNodeRef,
		transform,
		transition,
		isDragging,
	} = useSortable({ id: ordemServico.id });

	return (
		<div
			ref={setNodeRef}
			{...listeners}
			{...attributes}
			style={{
				transform: CSS.Transform.toString(transform),
				transition,
			}}
			className={cn(
				"cursor-grab space-y-2 rounded-lg border bg-white p-3 text-sm shadow-sm transition-shadow hover:shadow-md active:cursor-grabbing dark:bg-white/6",
				(isDragging || dragging) && "opacity-40",
				dragging && "cursor-grabbing shadow-lg opacity-100",
			)}
		>
			<p className="text-xs text-muted-foreground">
				Cliente: <span className="font-medium">{ordemServico.clienteNome}</span>
			</p>

			<div>
				<Link
					to="/gerenciar-ordens-servico/$ordemServicoId"
					params={{ ordemServicoId: ordemServico.id }}
					className="block font-medium hover:underline"
					onClick={(event) => event.stopPropagation()}
				>
					{ordemServico.veiculoPlaca}
				</Link>
				<p className="text-xs text-muted-foreground">
					{ordemServico.veiculoModelo}
				</p>
			</div>

			{(ordemServico.mecanicoNome || ordemServico.tags.length > 0) && (
				<div className="flex flex-col gap-1.5">
					{ordemServico.mecanicoNome && (
						<div className="flex w-fit items-center gap-2 rounded-full bg-secondary px-1.5 py-0.5 text-[11px] font-medium text-secondary-foreground">
							<Wrench className="size-3" />
							{ordemServico.mecanicoNome}
						</div>
					)}
					{ordemServico.tags.length > 0 && (
						<div className="flex flex-wrap gap-1">
							{ordemServico.tags.map((tag) => (
								<span
									key={tag}
									className={cn(
										"w-fit rounded-full px-1.5 py-0.5 text-[11px] font-medium",
										tagColor(tag),
									)}
								>
									{tag}
								</span>
							))}
						</div>
					)}
				</div>
			)}

			<div className="flex items-center justify-between border-t pt-2 text-xs">
				<span className="font-semibold">
					{formatCentsToBRL(ordemServico.valorTotalCentavos)}
				</span>
				<span className="flex items-center gap-1 text-muted-foreground">
					<Clock className="size-3" />
					{formatCardDate(ordemServico.createdAt)}
				</span>
			</div>
		</div>
	);
}
