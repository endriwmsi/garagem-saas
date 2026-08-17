import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarIcon } from "lucide-react";
import * as React from "react";
import { Button } from "#/shared/components/ui/button.tsx";
import { Calendar } from "#/shared/components/ui/calendar.tsx";
import { Input } from "#/shared/components/ui/input.tsx";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "#/shared/components/ui/popover.tsx";
import { cn } from "#/shared/lib/utils";

interface DateTimePickerProps {
	value?: Date | null;
	onChange?: (date: Date | undefined) => void;
	placeholder?: string;
	disabled?: boolean;
	id?: string;
	className?: string;
}

// Mesmo contrato value/onChange do DatePicker, mas mantém hora:minuto junto
// da data. Calendário e input de hora escrevem no mesmo Date — trocar a data
// preserva a hora já escolhida (ou 00:00 se ainda não houver), trocar a hora
// preserva a data já escolhida.
export function DateTimePicker({
	value,
	onChange,
	placeholder = "Selecione data e hora",
	disabled,
	id,
	className,
}: DateTimePickerProps) {
	const [open, setOpen] = React.useState(false);

	function handleSelectDate(date: Date | undefined) {
		if (!date) {
			onChange?.(undefined);
			return;
		}
		const next = new Date(date);
		if (value) {
			next.setHours(value.getHours(), value.getMinutes(), 0, 0);
		}
		onChange?.(next);
	}

	function handleTimeChange(event: React.ChangeEvent<HTMLInputElement>) {
		const [hours, minutes] = event.target.value.split(":").map(Number);
		if (Number.isNaN(hours) || Number.isNaN(minutes)) return;
		const next = new Date(value ?? new Date());
		next.setHours(hours, minutes, 0, 0);
		onChange?.(next);
	}

	return (
		<div className={cn("flex gap-2", className)}>
			<Popover open={open} onOpenChange={setOpen}>
				<PopoverTrigger asChild>
					<Button
						type="button"
						variant="outline"
						id={id}
						disabled={disabled}
						className={cn(
							"flex-1 justify-start px-2.5 font-normal",
							!value && "text-muted-foreground",
						)}
					>
						<CalendarIcon className="size-4" />
						{value ? format(value, "PPP", { locale: ptBR }) : placeholder}
					</Button>
				</PopoverTrigger>
				<PopoverContent className="w-auto p-0" align="start">
					<Calendar
						mode="single"
						locale={ptBR}
						selected={value ?? undefined}
						defaultMonth={value ?? undefined}
						onSelect={(date) => {
							handleSelectDate(date);
							setOpen(false);
						}}
					/>
				</PopoverContent>
			</Popover>
			<Input
				type="time"
				value={value ? format(value, "HH:mm") : ""}
				onChange={handleTimeChange}
				disabled={disabled || !value}
				className="w-28 h-9"
			/>
		</div>
	);
}
