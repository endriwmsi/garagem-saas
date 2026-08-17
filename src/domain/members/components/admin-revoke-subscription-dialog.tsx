import { useState } from "react";
import { toast } from "sonner";
import { useAdminRevokeSubscription } from "#/domain/assinaturas/hooks/use-assinaturas";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "#/shared/components/ui/alert-dialog";
import { Button } from "#/shared/components/ui/button";

interface AdminRevokeSubscriptionDialogProps {
	userId: string;
}

// Corta o acesso pago na hora — ver `admin-revoke-subscription.ts`.
export function AdminRevokeSubscriptionDialog({
	userId,
}: AdminRevokeSubscriptionDialogProps) {
	const [open, setOpen] = useState(false);
	const adminRevokeSubscription = useAdminRevokeSubscription();

	async function handleRevoke() {
		try {
			await adminRevokeSubscription.mutateAsync(userId);
			toast.success("Assinatura revogada.");
			setOpen(false);
		} catch (error) {
			console.error(error);
			toast.error(
				error instanceof Error ? error.message : "Erro ao revogar assinatura.",
			);
		}
	}

	return (
		<AlertDialog open={open} onOpenChange={setOpen}>
			<AlertDialogTrigger asChild>
				<Button variant="destructive">Revogar assinatura</Button>
			</AlertDialogTrigger>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>Revogar assinatura?</AlertDialogTitle>
					<AlertDialogDescription>
						O acesso pago deste usuário é cortado imediatamente, mesmo que o
						período pago ainda não tenha vencido. Ele precisa assinar de novo
						pra recuperar o acesso.
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel disabled={adminRevokeSubscription.isPending}>
						Cancelar
					</AlertDialogCancel>
					<AlertDialogAction
						onClick={(event) => {
							event.preventDefault();
							handleRevoke();
						}}
						disabled={adminRevokeSubscription.isPending}
						className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
					>
						{adminRevokeSubscription.isPending ? "Revogando..." : "Revogar"}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
