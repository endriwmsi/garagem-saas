import {
	closestCenter,
	DndContext,
	type DragEndEvent,
	PointerSensor,
	useSensor,
	useSensors,
} from "@dnd-kit/core";
import {
	SortableContext,
	useSortable,
	verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
	GripVertical,
	PanelTop,
	Plus,
	SquareSplitHorizontal,
	Trash2,
} from "lucide-react";
import { type Control, Controller, useFieldArray } from "react-hook-form";
import { Button } from "#/shared/components/ui/button";
import { Checkbox } from "#/shared/components/ui/checkbox";
import { Input } from "#/shared/components/ui/input";
import { Label } from "#/shared/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/shared/components/ui/select";
import {
	type CreateServiceInput,
	formFieldTypeSchema,
} from "../schemas/service";

const FIELD_TYPES = formFieldTypeSchema.options;

const FIELD_TYPE_LABELS: Record<(typeof FIELD_TYPES)[number], string> = {
	text: "Texto",
	currency: "Valor monetário",
	phone: "Telefone",
	cpf: "Documento (CPF/CNPJ)",
	cnpj: "Documento (CPF/CNPJ)",
};

// "cnpj" some da lista de novas escolhas — desde a unificação, um único
// campo "Documento" cobre os dois formatos (auto-detecção pelo nº de
// dígitos). Serviços antigos que já têm campo tipado "cnpj" continuam
// funcionando; a opção só reaparece no select quando é o valor atual,
// pra não sumir com a seleção existente ao editar.
const NEW_FIELD_TYPES = FIELD_TYPES.filter((type) => type !== "cnpj");

export function FieldArrayEditor({
	control,
}: {
	control: Control<CreateServiceInput>;
}) {
	const { fields, append, remove, move } = useFieldArray({
		control,
		name: "fields",
	});
	const sensors = useSensors(useSensor(PointerSensor));

	function handleDragEnd(event: DragEndEvent) {
		const { active, over } = event;
		if (!over || active.id === over.id) return;

		const oldIndex = fields.findIndex((field) => field.id === active.id);
		const newIndex = fields.findIndex((field) => field.id === over.id);
		move(oldIndex, newIndex);
	}

	return (
		<div className="space-y-3">
			{fields.length === 0 && (
				<p className="rounded-md border border-dashed p-4 text-sm text-muted-foreground">
					Nenhum campo ainda. Adicione os campos que este serviço precisa.
				</p>
			)}

			<DndContext
				sensors={sensors}
				collisionDetection={closestCenter}
				onDragEnd={handleDragEnd}
			>
				<SortableContext
					items={fields.map((field) => field.id)}
					strategy={verticalListSortingStrategy}
				>
					{fields.map((field, index) => (
						<SortableFieldRow
							key={field.id}
							id={field.id}
							index={index}
							control={control}
							onRemove={() => remove(index)}
						/>
					))}
				</SortableContext>
			</DndContext>

			<Button
				type="button"
				variant="outline"
				size="sm"
				onClick={() =>
					append({
						name: "",
						label: "",
						type: "text",
						required: false,
						width: "full",
					})
				}
			>
				<Plus className="size-4" />
				Adicionar campo
			</Button>
		</div>
	);
}

function SortableFieldRow({
	id,
	index,
	control,
	onRemove,
}: {
	id: string;
	index: number;
	control: Control<CreateServiceInput>;
	onRemove: () => void;
}) {
	const { attributes, listeners, setNodeRef, transform, transition } =
		useSortable({ id });
	const style = { transform: CSS.Transform.toString(transform), transition };
	const requiredCheckboxId = `required-${id}`;
	const nameFieldId = `field-name-${id}`;
	const labelFieldId = `field-label-${id}`;

	return (
		<div
			ref={setNodeRef}
			style={style}
			className="flex items-start gap-3 rounded-lg border bg-card p-3 shadow-sm"
		>
			<button
				type="button"
				{...attributes}
				{...listeners}
				className="mt-2 flex size-6 shrink-0 cursor-grab touch-none items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
				aria-label="Arrastar para reordenar"
			>
				<GripVertical className="size-4" />
			</button>

			<div className="grid flex-1 grid-cols-2 gap-x-3 gap-y-2">
				<Controller
					control={control}
					name={`fields.${index}.name`}
					render={({ field, fieldState }) => (
						<div className="space-y-1">
							<Label
								htmlFor={nameFieldId}
								className="text-xs text-muted-foreground"
							>
								Chave
							</Label>
							<Input
								id={nameFieldId}
								placeholder="ex: nome_completo"
								{...field}
							/>
							{fieldState.error && (
								<p className="text-xs text-destructive">
									{fieldState.error.message}
								</p>
							)}
						</div>
					)}
				/>
				<Controller
					control={control}
					name={`fields.${index}.label`}
					render={({ field, fieldState }) => (
						<div className="space-y-1">
							<Label
								htmlFor={labelFieldId}
								className="text-xs text-muted-foreground"
							>
								Rótulo exibido
							</Label>
							<Input
								id={labelFieldId}
								placeholder="ex: Nome completo"
								{...field}
							/>
							{fieldState.error && (
								<p className="text-xs text-destructive">
									{fieldState.error.message}
								</p>
							)}
						</div>
					)}
				/>

				<Controller
					control={control}
					name={`fields.${index}.type`}
					render={({ field }) => {
						const options =
							field.value === "cnpj" ? FIELD_TYPES : NEW_FIELD_TYPES;
						return (
							<div className="space-y-1">
								<Label className="text-xs text-muted-foreground">Tipo</Label>
								<Select value={field.value} onValueChange={field.onChange}>
									<SelectTrigger className="w-full">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{options.map((type) => (
											<SelectItem key={type} value={type}>
												{FIELD_TYPE_LABELS[type]}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
						);
					}}
				/>

				<Controller
					control={control}
					name={`fields.${index}.width`}
					render={({ field }) => (
						<div className="space-y-1">
							<Label className="text-xs text-muted-foreground">
								Espaço na tela de solicitação
							</Label>
							<Select value={field.value} onValueChange={field.onChange}>
								<SelectTrigger className="w-full">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="full">
										<PanelTop className="size-4" />
										Linha inteira
									</SelectItem>
									<SelectItem value="half">
										<SquareSplitHorizontal className="size-4" />
										Lado a lado (meia linha)
									</SelectItem>
								</SelectContent>
							</Select>
						</div>
					)}
				/>

				<div className="col-span-2 flex items-center gap-2 text-sm">
					<Controller
						control={control}
						name={`fields.${index}.required`}
						render={({ field }) => (
							<Checkbox
								id={requiredCheckboxId}
								checked={field.value}
								onCheckedChange={field.onChange}
							/>
						)}
					/>
					<label htmlFor={requiredCheckboxId} className="text-muted-foreground">
						Campo obrigatório
					</label>
				</div>
			</div>

			<Button
				type="button"
				variant="ghost"
				size="icon"
				className="text-muted-foreground hover:text-destructive"
				onClick={onRemove}
				aria-label="Remover campo"
			>
				<Trash2 className="size-4" />
			</Button>
		</div>
	);
}
