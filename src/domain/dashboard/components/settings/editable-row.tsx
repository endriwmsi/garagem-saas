import { Check, Loader2, Lock, Pencil, X } from "lucide-react";
import { useState, useTransition } from "react";
import { Button } from "#/shared/components/ui/button";
import { formatCNPJ, formatCPF } from "#/shared/components/ui/document-input";
import { Input } from "#/shared/components/ui/input";

interface EditableRowProps {
	label: string;
	value: string;
	onSave?: (value: string) => Promise<void>;
	locked?: boolean;
	inputType?: string;
	placeholder?: string;
	format?: "phone" | "cep" | "cpf" | "cnpj";
}

export function EditableRow({
	label,
	value,
	onSave,
	locked,
	inputType = "text",
	placeholder,
	format,
}: EditableRowProps) {
	const [isEditing, setIsEditing] = useState(false);
	const [editValue, setEditValue] = useState(value);
	const [isPending, startTransition] = useTransition();

	const handleSave = () => {
		if (!onSave) return;
		startTransition(async () => {
			try {
				await onSave(editValue);
				setIsEditing(false);
			} catch {
				// stay in edit mode — error already toasted by the handler
			}
		});
	};

	const handleCancel = () => {
		setEditValue(value);
		setIsEditing(false);
	};

	const formatInputValue = (v: string) => {
		if (format === "phone") {
			const digits = v.replace(/\D/g, "");
			if (digits.length <= 11) {
				return digits.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
			}
			return digits.slice(0, 11).replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
		}
		if (format === "cep") {
			const digits = v.replace(/\D/g, "").slice(0, 8);
			return digits.replace(/(\d{5})(\d{3})/, "$1-$2");
		}
		if (format === "cpf") {
			return formatCPF(v.replace(/\D/g, ""));
		}
		if (format === "cnpj") {
			return formatCNPJ(v.replace(/\D/g, ""));
		}
		return v;
	};

	const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		setEditValue(formatInputValue(e.target.value));
	};

	return (
		<div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 py-2 sm:py-3 min-h-auto sm:min-h-11">
			<span className="text-xs sm:text-sm text-muted-foreground w-20 sm:w-28 shrink-0 truncate">
				{label}
			</span>

			{isEditing ? (
				<div className="flex items-center gap-1 sm:gap-2 flex-1">
					<Input
						value={editValue}
						onChange={handleInputChange}
						onKeyDown={(e) => {
							if (e.key === "Enter") handleSave();
							if (e.key === "Escape") handleCancel();
						}}
						autoFocus
						className="h-7 sm:h-8 text-xs sm:text-sm"
						type={inputType}
						placeholder={placeholder}
						disabled={isPending}
						maxLength={
							format === "cep"
								? 9
								: format === "phone"
									? 15
									: format === "cpf"
										? 14
										: format === "cnpj"
											? 18
											: undefined
						}
					/>
					<Button
						type="button"
						size="icon"
						variant="ghost"
						onClick={handleSave}
						className="h-6 w-6 sm:h-7 sm:w-7 shrink-0"
						disabled={isPending}
					>
						{isPending ? (
							<Loader2 className="h-3 w-3 sm:h-3.5 sm:w-3.5 animate-spin" />
						) : (
							<Check className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-green-500" />
						)}
					</Button>
					<Button
						type="button"
						size="icon"
						variant="ghost"
						onClick={handleCancel}
						className="h-6 w-6 sm:h-7 sm:w-7 shrink-0"
						disabled={isPending}
					>
						<X className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
					</Button>
				</div>
			) : (
				<div className="flex items-center justify-between flex-1 min-w-0">
					<span className="text-xs sm:text-sm font-medium truncate">
						{value || "—"}
					</span>
					<div className="shrink-0 ml-2">
						{locked ? (
							<Lock className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-muted-foreground/40" />
						) : onSave ? (
							<Button
								type="button"
								size="icon"
								variant="ghost"
								onClick={() => setIsEditing(true)}
								className="h-6 w-6 sm:h-7 sm:w-7"
							>
								<Pencil className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-muted-foreground" />
							</Button>
						) : null}
					</div>
				</div>
			)}
		</div>
	);
}
