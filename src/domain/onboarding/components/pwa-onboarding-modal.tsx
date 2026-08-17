import { useEffect, useState } from "react";
import { isStandalone } from "../lib/install-prompt";
import { type OnboardingStep, PwaSetupModal } from "./pwa-setup-modal";

interface PwaOnboardingModalProps {
	userId: string;
}

export function PwaOnboardingModal({ userId }: PwaOnboardingModalProps) {
	const storageKey = `pwa-onboarding:${userId}`;
	const [open, setOpen] = useState(false);
	const [steps, setSteps] = useState<OnboardingStep[]>([]);

	// Só decide o que mostrar no client (instalado/permissão são fatos do
	// browser, não existem durante SSR) — por isso roda num efeito, não no
	// corpo do componente.
	useEffect(() => {
		if (localStorage.getItem(storageKey)) return;

		const needsInstall = !isStandalone();
		const notificationPermission =
			typeof Notification === "undefined"
				? "unsupported"
				: Notification.permission;
		const needsNotifications =
			notificationPermission === "default" ||
			notificationPermission === "denied";

		const nextSteps: OnboardingStep[] = [];
		if (needsInstall) nextSteps.push("install");
		if (needsNotifications) nextSteps.push("notifications");

		if (nextSteps.length === 0) {
			localStorage.setItem(storageKey, "done");
			return;
		}

		setSteps(nextSteps);
		setOpen(true);
	}, [storageKey]);

	if (steps.length === 0) return null;

	function handleOpenChange(next: boolean) {
		if (!next) localStorage.setItem(storageKey, "done");
		setOpen(next);
	}

	return (
		<PwaSetupModal open={open} onOpenChange={handleOpenChange} steps={steps} />
	);
}
