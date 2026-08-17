import { useEffect, useState } from "react";
import { useSubscribeToPush } from "#/domain/push/hooks/use-push-subscription";
import { Button } from "#/shared/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "#/shared/components/ui/dialog";
import { PwaInstallGuide } from "./pwa-install-guide";

export type OnboardingStep = "install" | "notifications";

interface PwaSetupModalProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	steps: OnboardingStep[];
}

export function PwaSetupModal({
	open,
	onOpenChange,
	steps,
}: PwaSetupModalProps) {
	const [stepIndex, setStepIndex] = useState(0);
	const subscribeToPush = useSubscribeToPush();

	// Reabrir sempre começa do primeiro step.
	useEffect(() => {
		if (open) setStepIndex(0);
	}, [open]);

	if (steps.length === 0) return null;

	const currentStep = steps[stepIndex];
	const isLastStep = stepIndex === steps.length - 1;

	function handleNext() {
		if (isLastStep) {
			onOpenChange(false);
			return;
		}
		setStepIndex((index) => index + 1);
	}

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
				<DialogHeader>
					<DialogTitle>
						{currentStep === "install"
							? "Instale o app"
							: "Ative as notificações"}
					</DialogTitle>
				</DialogHeader>

				{currentStep === "install" && <PwaInstallGuide />}

				{currentStep === "notifications" && (
					<div className="space-y-3 text-sm text-muted-foreground">
						{typeof Notification !== "undefined" &&
						Notification.permission === "denied" ? (
							<p>
								As notificações estão bloqueadas pelo navegador. Habilite
								manualmente nas configurações do site pra receber avisos de
								comissão, saque e ações.
							</p>
						) : (
							<>
								<p>
									Ative as notificações pra saber na hora quando receber uma
									comissão, uma ação nova ou um valor liberado pra saque.
								</p>
								<Button
									type="button"
									className="w-full"
									onClick={() => subscribeToPush.mutate()}
									disabled={subscribeToPush.isPending}
								>
									Ativar notificações
								</Button>
							</>
						)}
					</div>
				)}

				<DialogFooter>
					{stepIndex > 0 && (
						<Button
							type="button"
							variant="outline"
							onClick={() => setStepIndex((index) => index - 1)}
						>
							Voltar
						</Button>
					)}
					<Button type="button" variant="ghost" onClick={handleNext}>
						{isLastStep ? "Concluir" : "Próximo"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
