import {
	closestCenter,
	DndContext,
	type DragEndEvent,
	PointerSensor,
	useSensor,
	useSensors,
} from "@dnd-kit/core";
import {
	arrayMove,
	SortableContext,
	useSortable,
	verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import type { ReactNode } from "react";

interface SortableListProps<T extends { id: string }> {
	items: T[];
	onReorder: (items: T[]) => void;
	renderItem: (item: T) => ReactNode;
}

/**
 * Lista arrastável genérica — a UI solta um `PATCH` em lote com a nova
 * sequência ao final do drag, sem tela de "salvar ordem" separada (seção
 * 5.3). Usada para reordenar `services` e `form_field`.
 */
export function SortableList<T extends { id: string }>({
	items,
	onReorder,
	renderItem,
}: SortableListProps<T>) {
	const sensors = useSensors(useSensor(PointerSensor));

	function handleDragEnd(event: DragEndEvent) {
		const { active, over } = event;
		if (!over || active.id === over.id) return;

		const oldIndex = items.findIndex((item) => item.id === active.id);
		const newIndex = items.findIndex((item) => item.id === over.id);
		onReorder(arrayMove(items, oldIndex, newIndex));
	}

	return (
		<DndContext
			sensors={sensors}
			collisionDetection={closestCenter}
			onDragEnd={handleDragEnd}
		>
			<SortableContext
				items={items.map((item) => item.id)}
				strategy={verticalListSortingStrategy}
			>
				<div className="space-y-2">
					{items.map((item) => (
						<SortableRow key={item.id} id={item.id}>
							{renderItem(item)}
						</SortableRow>
					))}
				</div>
			</SortableContext>
		</DndContext>
	);
}

function SortableRow({ id, children }: { id: string; children: ReactNode }) {
	const { attributes, listeners, setNodeRef, transform, transition } =
		useSortable({ id });
	const style = { transform: CSS.Transform.toString(transform), transition };

	return (
		<div ref={setNodeRef} style={style} className="flex items-center gap-2">
			<button
				type="button"
				{...attributes}
				{...listeners}
				className="cursor-grab touch-none text-muted-foreground"
			>
				<GripVertical className="size-4" />
			</button>
			<div className="flex-1">{children}</div>
		</div>
	);
}
