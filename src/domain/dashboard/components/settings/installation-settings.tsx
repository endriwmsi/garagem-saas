import { Check, Loader2, Pencil, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "#/shared/components/ui/button";
import { Card, CardContent } from "#/shared/components/ui/card";
import {
	CurrencyInput,
	formatCentsToBRL,
} from "#/shared/components/ui/currency-input";
import {
	useInstanceSettings,
	useUpdateValorHora,
} from "../../hooks/use-configuracoes";

/**
 * "Valor da hora trabalhada" — base do cálculo automático de preço de item
 * de serviço cobrado por tempo (ver `ordem-servico-form.tsx`). Só a
 * instalação como um todo tem esse valor, não por mecânico.
 */
export function InstallationSettings() {
	const settingsQuery = useInstanceSettings();
	const updateValorHora = useUpdateValorHora();

	const [isEditing, setIsEditing] = useState(false);
	const [valorHoraCentavos, setValorHoraCentavos] = useState(0);

	function startEditing() {
		setValorHoraCentavos(settingsQuery.data?.valorHoraCentavos ?? 0);
		setIsEditing(true);
	}

	async function handleSave() {
		try {
			await updateValorHora.mutateAsync({ valorHoraCentavos });
			toast.success("Valor da hora atualizado.");
			setIsEditing(false);
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Erro ao atualizar.",
			);
		}
	}

	return (
		<Card className="border bg-linear-to-br from-neutral-100 via-neutral-100 to-neutral-200 dark:from-neutral-950 dark:via-neutral-950 dark:to-neutral-800">
			<CardContent className="flex flex-col gap-1 pt-0">
				<div className="flex flex-col gap-2 py-2 sm:flex-row sm:items-center sm:gap-4 sm:py-3">
					<span className="w-20 shrink-0 truncate text-xs text-muted-foreground sm:w-40 sm:text-sm">
						Valor da hora trabalhada
					</span>

					{isEditing ? (
						<div className="flex flex-1 items-center gap-2">
							<CurrencyInput
								value={valorHoraCentavos}
								onChange={setValorHoraCentavos}
								autoFocus
								className="h-8 flex-1 text-sm sm:max-w-40"
								disabled={updateValorHora.isPending}
								onKeyDown={(event) => {
									if (event.key === "Enter") handleSave();
									if (event.key === "Escape") setIsEditing(false);
								}}
							/>
							<Button
								type="button"
								size="icon"
								variant="ghost"
								onClick={handleSave}
								className="h-7 w-7 shrink-0"
								disabled={updateValorHora.isPending}
							>
								{updateValorHora.isPending ? (
									<Loader2 className="h-3.5 w-3.5 animate-spin" />
								) : (
									<Check className="h-3.5 w-3.5 text-green-500" />
								)}
							</Button>
							<Button
								type="button"
								size="icon"
								variant="ghost"
								onClick={() => setIsEditing(false)}
								className="h-7 w-7 shrink-0"
								disabled={updateValorHora.isPending}
							>
								<X className="h-3.5 w-3.5" />
							</Button>
						</div>
					) : (
						<div className="flex flex-1 items-center justify-between">
							<span className="text-sm font-medium">
								{formatCentsToBRL(settingsQuery.data?.valorHoraCentavos ?? 0)}
							</span>
							<Button
								type="button"
								size="icon"
								variant="ghost"
								onClick={startEditing}
								className="h-7 w-7"
							>
								<Pencil className="h-3.5 w-3.5 text-muted-foreground" />
							</Button>
						</div>
					)}
				</div>

				<p className="text-xs text-muted-foreground">
					Usado pra calcular automaticamente o preço de itens de serviço
					cobrados por tempo trabalhado (horas × valor da hora).
				</p>
			</CardContent>
		</Card>
	);
}
