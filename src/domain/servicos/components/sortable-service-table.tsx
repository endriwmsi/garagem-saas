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
import {
	type ColumnDef,
	flexRender,
	getCoreRowModel,
	type Row,
	useReactTable,
} from "@tanstack/react-table";
import { createContext } from "react";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/shared/components/ui/table";

export const DragHandleContext = createContext<{
	attributes: ReturnType<typeof useSortable>["attributes"];
	listeners: ReturnType<typeof useSortable>["listeners"];
} | null>(null);

interface SortableServiceTableProps<TData extends { id: string }> {
	columns: ColumnDef<TData, unknown>[];
	data: TData[];
	onReorder: (items: TData[]) => void;
	emptyMessage?: string;
}

// Mesmo padrão visual de `DataTable` (rounded border, odd:bg-muted/20), mas
// com linhas arrastáveis via dnd-kit — `DataTable` é só apresentação de
// propósito (sem estado de ordem), então a versão sortable vive à parte em
// vez de sobrecarregar o componente compartilhado.
export function SortableServiceTable<TData extends { id: string }>({
	columns,
	data,
	onReorder,
	emptyMessage = "Nenhum resultado encontrado.",
}: SortableServiceTableProps<TData>) {
	const sensors = useSensors(useSensor(PointerSensor));
	const table = useReactTable({
		data,
		columns,
		getCoreRowModel: getCoreRowModel(),
		getRowId: (row) => row.id,
	});

	function handleDragEnd(event: DragEndEvent) {
		const { active, over } = event;
		if (!over || active.id === over.id) return;

		const oldIndex = data.findIndex((item) => item.id === active.id);
		const newIndex = data.findIndex((item) => item.id === over.id);
		onReorder(arrayMove(data, oldIndex, newIndex));
	}

	return (
		<div className="rounded-md border">
			<DndContext
				sensors={sensors}
				collisionDetection={closestCenter}
				onDragEnd={handleDragEnd}
			>
				<Table>
					<TableHeader>
						{table.getHeaderGroups().map((headerGroup) => (
							<TableRow key={headerGroup.id}>
								{headerGroup.headers.map((header) => (
									<TableHead key={header.id}>
										{header.isPlaceholder
											? null
											: flexRender(
													header.column.columnDef.header,
													header.getContext(),
												)}
									</TableHead>
								))}
							</TableRow>
						))}
					</TableHeader>
					<TableBody>
						{table.getRowModel().rows.length > 0 ? (
							<SortableContext
								items={data.map((item) => item.id)}
								strategy={verticalListSortingStrategy}
							>
								{table.getRowModel().rows.map((row) => (
									<SortableTableRow key={row.id} row={row} />
								))}
							</SortableContext>
						) : (
							<TableRow>
								<TableCell
									colSpan={columns.length}
									className="h-24 text-center text-muted-foreground"
								>
									{emptyMessage}
								</TableCell>
							</TableRow>
						)}
					</TableBody>
				</Table>
			</DndContext>
		</div>
	);
}

function SortableTableRow<TData>({ row }: { row: Row<TData> }) {
	const {
		attributes,
		listeners,
		setNodeRef,
		transform,
		transition,
		isDragging,
	} = useSortable({ id: row.id });

	return (
		<DragHandleContext.Provider value={{ attributes, listeners }}>
			<TableRow
				ref={setNodeRef}
				style={{
					transform: CSS.Transform.toString(transform),
					transition,
				}}
				data-dragging={isDragging}
				className="odd:bg-muted/20 data-[dragging=true]:relative data-[dragging=true]:z-10 data-[dragging=true]:bg-accent"
			>
				{row.getVisibleCells().map((cell) => (
					<TableCell key={cell.id}>
						{flexRender(cell.column.columnDef.cell, cell.getContext())}
					</TableCell>
				))}
			</TableRow>
		</DragHandleContext.Provider>
	);
}
