import { Badge } from "#/shared/components/ui/badge";
import { cn } from "#/shared/lib/utils";

interface PreviewField {
	id: string;
	label: string;
	type: string;
	required: boolean;
	width: "full" | "half";
}

/**
 * Grid de 2 colunas seguindo `order` (seção 5.3): um campo `full` ocupa a
 * linha inteira (`col-span-2`, sempre quebra antes/depois); campos `half`
 * ficam com 1 coluna e se pareiam dois a dois na sequência — o auto-placement
 * do CSS Grid já resolve sozinho o "sobrar um half no fim" sem lógica extra.
 * Reaproveitado como formulário de preenchimento de verdade na Fase 7.
 */
export function FormBuilderPreview({ fields }: { fields: PreviewField[] }) {
	if (fields.length === 0) {
		return (
			<p className="text-sm text-muted-foreground">Nenhum campo configurado.</p>
		);
	}

	return (
		<div className="grid grid-cols-2 gap-4">
			{fields.map((field) => (
				<div
					key={field.id}
					className={cn(
						"rounded-md border p-3",
						field.width === "full" && "col-span-2",
					)}
				>
					<div className="flex items-center justify-between gap-2">
						<span className="text-sm font-medium">{field.label}</span>
						{field.required && <Badge variant="outline">obrigatório</Badge>}
					</div>
					<span className="text-xs text-muted-foreground">{field.type}</span>
				</div>
			))}
		</div>
	);
}
