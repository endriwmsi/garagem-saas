export interface BeforeInstallPromptEvent extends Event {
	prompt: () => Promise<void>;
	userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let initialized = false;

// `beforeinstallprompt` dispara cedo (antes do usuário chegar no dashboard) e
// só pode ser capturado uma vez — se nada estiver ouvindo quando ele disparar,
// o evento se perde. Por isso é iniciado no `__root.tsx` (toda rota), não só
// dentro do modal do dashboard.
export function initInstallPromptCapture(): void {
	if (initialized || typeof window === "undefined") return;
	initialized = true;

	window.addEventListener("beforeinstallprompt", (event) => {
		event.preventDefault();
		deferredPrompt = event as BeforeInstallPromptEvent;
	});

	window.addEventListener("appinstalled", () => {
		deferredPrompt = null;
	});
}

export function getDeferredInstallPrompt(): BeforeInstallPromptEvent | null {
	return deferredPrompt;
}

export function clearDeferredInstallPrompt(): void {
	deferredPrompt = null;
}

export function isIos(): boolean {
	return /iPad|iPhone|iPod/.test(navigator.userAgent);
}

export function isStandalone(): boolean {
	return (
		window.matchMedia("(display-mode: standalone)").matches ||
		(navigator as Navigator & { standalone?: boolean }).standalone === true
	);
}
