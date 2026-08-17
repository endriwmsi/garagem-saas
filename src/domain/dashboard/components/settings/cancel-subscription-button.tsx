import { useState } from "react";
import { toast } from "sonner";
import { useCancelSubscription } from "#/domain/assinaturas/hooks/use-assinaturas";
import { Button } from "#/shared/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "#/shared/components/ui/dialog";

export function CancelSubscriptionButton() {
	const [open, setOpen] = useState(false);
	const cancelSubscription = useCancelSubscription();

	async function handleCancel() {
		try {
			await cancelSubscription.mutateAsync();
			setOpen(false);
			toast.success("Assinatura cancelada.");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Erro ao cancelar assinatura.",
			);
		}
	}

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger className="w-full" asChild>
				<Button variant="destructive" className="cursor-pointer">
					Cancelar assinatura
				</Button>
			</DialogTrigger>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>Cancelar assinatura</DialogTitle>
					<DialogDescription>
						Tem certeza que deseja cancelar sua assinatura? Você perderá acesso
						à plataforma ao final do período atual.
					</DialogDescription>
				</DialogHeader>
				<DialogFooter>
					<Button
						variant="outline"
						onClick={() => setOpen(false)}
						disabled={cancelSubscription.isPending}
					>
						Manter assinatura
					</Button>
					<Button
						variant="destructive"
						onClick={handleCancel}
						disabled={cancelSubscription.isPending}
					>
						{cancelSubscription.isPending
							? "Cancelando..."
							: "Confirmar cancelamento"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
