import { format } from "date-fns";
import { useState } from "react";
import { toast } from "sonner";
import { useAdminActivateSubscription } from "#/domain/assinaturas/hooks/use-assinaturas";
import { useActivePlans } from "#/domain/planos/hooks/use-planos";
import { Button } from "#/shared/components/ui/button";
import { DatePicker } from "#/shared/components/ui/date-picker";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "#/shared/components/ui/dialog";
import { Label } from "#/shared/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/shared/components/ui/select";

interface AdminActivateSubscriptionDialogProps {
	userId: string;
}

// Libera acesso pago pro member sem cobrança PIX (cortesia/negociação fora
// da plataforma) — admin escolhe o plano e a data de vencimento; ver
// `admin-activate-subscription.ts`.
export function AdminActivateSubscriptionDialog({
	userId,
}: AdminActivateSubscriptionDialogProps) {
	const [open, setOpen] = useState(false);
	const [planId, setPlanId] = useState<string>("");
	const [endDate, setEndDate] = useState<Date | undefined>(undefined);

	const plansQuery = useActivePlans();
	const adminActivateSubscription = useAdminActivateSubscription();

	async function handleConfirm() {
		if (!planId || !endDate) return;

		try {
			await adminActivateSubscription.mutateAsync({
				userId,
				planId,
				endDate: format(endDate, "yyyy-MM-dd"),
			});
			toast.success("Assinatura ativada.");
			setOpen(false);
			setPlanId("");
			setEndDate(undefined);
		} catch (error) {
			console.error(error);
			toast.error(
				error instanceof Error ? error.message : "Erro ao ativar assinatura.",
			);
		}
	}

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>
				<Button variant="outline">Ativar assinatura manualmente</Button>
			</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Ativar assinatura manualmente</DialogTitle>
					<DialogDescription>
						Libera acesso pago pra este usuário sem cobrança, até a data
						escolhida.
					</DialogDescription>
				</DialogHeader>

				<div className="space-y-4">
					<div className="space-y-1.5">
						<Label>Plano</Label>
						<Select value={planId} onValueChange={setPlanId}>
							<SelectTrigger className="w-full">
								<SelectValue placeholder="Selecione um plano" />
							</SelectTrigger>
							<SelectContent>
								{plansQuery.data?.map((plan) => (
									<SelectItem key={plan.id} value={plan.id}>
										{plan.name}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>

					<div className="space-y-1.5">
						<Label>Vencimento</Label>
						<DatePicker value={endDate} onChange={setEndDate} />
					</div>
				</div>

				<DialogFooter>
					<Button
						variant="outline"
						onClick={() => setOpen(false)}
						disabled={adminActivateSubscription.isPending}
					>
						Cancelar
					</Button>
					<Button
						onClick={handleConfirm}
						disabled={
							!planId || !endDate || adminActivateSubscription.isPending
						}
					>
						{adminActivateSubscription.isPending ? "Ativando..." : "Ativar"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
