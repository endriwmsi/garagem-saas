import { toast } from "sonner";
import { useUpdateTrialDuration } from "#/domain/dashboard/hooks/use-configuracoes";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";
import { EditableRow } from "./editable-row";

interface InstanceSettingsCardProps {
	trialDurationDays: number;
}

export function InstanceSettingsCard({
	trialDurationDays,
}: InstanceSettingsCardProps) {
	const updateTrialDuration = useUpdateTrialDuration();

	async function handleSave(value: string) {
		const days = Number(value);
		if (!Number.isInteger(days) || days < 1 || days > 90) {
			toast.error("Informe um número inteiro entre 1 e 90.");
			throw new Error("invalid trial duration");
		}
		try {
			await updateTrialDuration.mutateAsync(days);
			toast.success("Duração do trial atualizada.");
		} catch (error) {
			toast.error(
				error instanceof Error
					? error.message
					: "Falha ao atualizar a duração do trial.",
			);
			throw error;
		}
	}

	return (
		<Card className="rounded-sm border border-t-3 bg-linear-to-br from-neutral-50 via-neutral-100 to-neutral-200 dark:from-neutral-950 dark:via-neutral-950 dark:to-neutral-800">
			<CardHeader className="pb-2">
				<CardTitle className="xl:text-lg">
					Configurações da instalação
				</CardTitle>
			</CardHeader>
			<CardContent>
				<EditableRow
					label="Trial (dias)"
					value={String(trialDurationDays)}
					onSave={handleSave}
					inputType="number"
					placeholder="7"
				/>
				<p className="mt-1 text-xs text-muted-foreground">
					Duração do período de teste gratuito aplicada a todo cadastro novo de
					member.
				</p>
			</CardContent>
		</Card>
	);
}
