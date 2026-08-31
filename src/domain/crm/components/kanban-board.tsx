import {
	closestCorners,
	DndContext,
	type DragEndEvent,
	type DragOverEvent,
	DragOverlay,
	type DragStartEvent,
	PointerSensor,
	useSensor,
	useSensors,
} from "@dnd-kit/core";
import { arrayMove } from "@dnd-kit/sortable";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { schema } from "#/core/db";
import type { OrdemServicoListItem } from "#/domain/ordens-servico/components/ordem-servico-columns";
import { useUpdateEstagio } from "#/domain/ordens-servico/hooks/use-ordens-servico";
import { KanbanCard } from "./kanban-card";
import { KanbanColumn } from "./kanban-column";

type Estagio = typeof schema.estagioFunil.$inferSelect;
type ColumnsState = Record<string, OrdemServicoListItem[]>;

function buildColumns(
	estagios: Estagio[],
	ordensServico: OrdemServicoListItem[],
): ColumnsState {
	const columns: ColumnsState = {};
	for (const estagio of estagios) columns[estagio.id] = [];
	for (const os of ordensServico) {
		if (!columns[os.estagioId]) columns[os.estagioId] = [];
		columns[os.estagioId].push(os);
	}
	return columns;
}

export function KanbanBoard({
	estagios,
	ordensServico,
}: {
	estagios: Estagio[];
	ordensServico: OrdemServicoListItem[];
}) {
	const sensors = useSensors(
		useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
	);
	const updateEstagio = useUpdateEstagio();

	// Estado local por coluna — dnd-kit precisa de listas mutáveis pra animar
	// reordenação/troca de coluna durante o drag. O servidor não guarda ordem
	// dentro do estágio, só o estágio em si: reorganização dentro da mesma
	// coluna é só visual (volta ao ordenar por `createdAt` no próximo refetch).
	const [columns, setColumns] = useState<ColumnsState>(() =>
		buildColumns(estagios, ordensServico),
	);
	const [activeId, setActiveId] = useState<string | null>(null);
	const [activeWidth, setActiveWidth] = useState<number | null>(null);
	const rafRef = useRef<number | null>(null);

	useEffect(() => {
		setColumns(buildColumns(estagios, ordensServico));
	}, [estagios, ordensServico]);

	useEffect(() => {
		return () => {
			if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
		};
	}, []);

	function findContainer(id: string) {
		if (id in columns) return id;
		return Object.keys(columns).find((key) =>
			columns[key].some((os) => os.id === id),
		);
	}

	const activeOrdemServico = activeId
		? Object.values(columns)
				.flat()
				.find((os) => os.id === activeId)
		: undefined;

	function handleDragStart(event: DragStartEvent) {
		setActiveId(event.active.id as string);
		setActiveWidth(event.active.rect.current.initial?.width ?? null);
	}

	// Só mexe no estado ao TROCAR de coluna — reordenar dentro da mesma coluna
	// fica por conta do próprio `SortableContext` (puramente visual, via
	// transform, sem re-render da lista). Se a gente também reordenar aqui a
	// cada `onDragOver` dentro da mesma coluna, o layout muda a cada chamada,
	// o que desloca o card sob o cursor, o que dispara `onDragOver` de novo
	// com um alvo diferente — ping-pong infinito ("Maximum update depth
	// exceeded"). Ao cruzar de coluna, a posição de entrada usa a direção do
	// cursor (acima/abaixo do centro do card sob ele) em vez do índice cru do
	// item sobrevoado — é o que evita esse mesmo ping-pong nessa transição
	// pontual. Posição final dentro da coluna de destino é resolvida no drop
	// (`handleDragEnd`, via `arrayMove`).
	// Adiado pro próximo animation frame de propósito: aplicar a troca de
	// coluna síncrona dentro do próprio callback do dnd-kit faz o
	// MutationObserver dele remeasurar o DOM ainda dentro do mesmo commit,
	// que pode devolver um `over` diferente e disparar outro `onDragOver` na
	// hora — exatamente o ping-pong ativo/over-flip-flop na borda entre duas
	// colunas que vira "Maximum update depth exceeded" (bug conhecido do
	// dnd-kit 6.3.1 + React 19, github.com/clauderic/dnd-kit/issues/1678).
	// Um rAF quebra essa cadeia síncrona: cada frame processa só a posição
	// mais recente do cursor.
	function handleDragOver(event: DragOverEvent) {
		const { active, over } = event;
		if (!over) return;

		if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
		rafRef.current = requestAnimationFrame(() => {
			rafRef.current = null;

			const activeContainer = findContainer(active.id as string);
			const overContainer = findContainer(over.id as string);
			if (
				!activeContainer ||
				!overContainer ||
				activeContainer === overContainer
			)
				return;

			setColumns((prev) => {
				const activeItems = prev[activeContainer];
				const overItems = prev[overContainer];
				const activeIndex = activeItems.findIndex((os) => os.id === active.id);
				if (activeIndex === -1) return prev;

				let insertAt = overItems.length;
				if (over.id !== overContainer) {
					const overIndex = overItems.findIndex((os) => os.id === over.id);
					if (overIndex !== -1) {
						const activeRect =
							active.rect.current.translated ?? active.rect.current.initial;
						const isBelow = activeRect
							? activeRect.top > over.rect.top + over.rect.height / 2
							: false;
						insertAt = overIndex + (isBelow ? 1 : 0);
					}
				}

				const movedItem = {
					...activeItems[activeIndex],
					estagioId: overContainer,
				};
				const newOverItems = [...overItems];
				newOverItems.splice(insertAt, 0, movedItem);

				return {
					...prev,
					[activeContainer]: activeItems.filter((os) => os.id !== active.id),
					[overContainer]: newOverItems,
				};
			});
		});
	}

	async function handleDragEnd(event: DragEndEvent) {
		if (rafRef.current !== null) {
			cancelAnimationFrame(rafRef.current);
			rafRef.current = null;
		}

		const { active, over } = event;
		setActiveId(null);
		setActiveWidth(null);
		if (!over) return;

		const activeContainer = findContainer(active.id as string);
		const overContainer = findContainer(over.id as string);
		if (!activeContainer || !overContainer) return;

		if (activeContainer === overContainer) {
			const items = columns[activeContainer];
			const activeIndex = items.findIndex((os) => os.id === active.id);
			const overIndex = items.findIndex((os) => os.id === over.id);
			if (activeIndex !== -1 && overIndex !== -1 && activeIndex !== overIndex) {
				setColumns((prev) => ({
					...prev,
					[activeContainer]: arrayMove(
						prev[activeContainer],
						activeIndex,
						overIndex,
					),
				}));
			}
		}

		const original = ordensServico.find((os) => os.id === active.id);
		if (!original || original.estagioId === overContainer) return;

		try {
			await updateEstagio.mutateAsync({
				id: active.id as string,
				estagioId: overContainer,
			});
		} catch (error) {
			setColumns(buildColumns(estagios, ordensServico));
			toast.error(
				error instanceof Error ? error.message : "Falha ao mover a OS.",
			);
		}
	}

	return (
		<DndContext
			sensors={sensors}
			collisionDetection={closestCorners}
			onDragStart={handleDragStart}
			onDragOver={handleDragOver}
			onDragEnd={handleDragEnd}
		>
			<div className="thin-scrollbar scroll-fade-x flex h-full min-h-0 gap-3 overflow-x-auto pb-2">
				{estagios.map((estagio) => (
					<KanbanColumn
						key={estagio.id}
						estagio={estagio}
						ordensServico={columns[estagio.id] ?? []}
					/>
				))}
			</div>
			<DragOverlay>
				{activeOrdemServico && (
					<div style={activeWidth ? { width: activeWidth } : undefined}>
						<KanbanCard ordemServico={activeOrdemServico} dragging />
					</div>
				)}
			</DragOverlay>
		</DndContext>
	);
}
