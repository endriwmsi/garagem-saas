import { useState } from "react";
import { Button } from "#/shared/components/ui/button";
import { cn } from "#/shared/lib/utils";
import {
	clearDeferredInstallPrompt,
	getDeferredInstallPrompt,
	isIos,
} from "../lib/install-prompt";

type Platform = "ios" | "android";

interface InstallStep {
	title: string;
	description: string;
	// Print de tela cheia do passo. Salvar em public/pwa-guide/.
	imageSrc: string;
}

const IOS_STEPS: InstallStep[] = [
	{
		title: "Toque em Compartilhar",
		description:
			"No Safari, toque no ícone de compartilhar (o quadrado com a seta pra cima).",
		imageSrc: "/assets/images/pwa-guide/ios-pwa-guide-01.jpg",
	},
	{
		title: 'Toque em "Adicionar à Tela de Início"',
		description: "Role as opções do menu até encontrar essa opção.",
		imageSrc: "/assets/images/pwa-guide/ios-pwa-guide-02.jpg",
	},
	{
		title: "Confirme",
		description:
			'Toque em "Adicionar" no canto superior direito. O app aparece na sua tela inicial.',
		imageSrc: "/assets/images/pwa-guide/ios-pwa-guide-03.jpg",
	},
];

const ANDROID_STEPS: InstallStep[] = [
	{
		title: "Abra o menu do navegador",
		description: "Toque no ícone de três pontinhos no canto superior direito.",
		imageSrc: "/assets/images/pwa-guide/android-pwa-guide-01.jpg",
	},
	{
		title: 'Toque em "Instalar e criar atalho"',
		description: "Role o menu até encontrar essa opção.",
		imageSrc: "/assets/images/pwa-guide/android-pwa-guide-02.png",
	},
	{
		title: "Confirme o nome do atalho",
		description: 'Toque em "Adicionar" pra continuar.',
		imageSrc: "/assets/images/pwa-guide/android-pwa-guide-03.jpg",
	},
	{
		title: "Adicione à tela inicial",
		description:
			'Toque em "Adicionar" nessa última confirmação. O app aparece na sua tela inicial.',
		imageSrc: "/assets/images/pwa-guide/android-pwa-guide-04.jpg",
	},
];

export function PwaInstallGuide() {
	const [platform, setPlatform] = useState<Platform>(
		isIos() ? "ios" : "android",
	);
	const [stepIndex, setStepIndex] = useState(0);
	const hasNativePrompt = Boolean(getDeferredInstallPrompt());

	const steps = platform === "ios" ? IOS_STEPS : ANDROID_STEPS;
	const step = steps[stepIndex];
	const isFirstStep = stepIndex === 0;
	const isLastStep = stepIndex === steps.length - 1;

	function selectPlatform(next: Platform) {
		setPlatform(next);
		setStepIndex(0);
	}

	async function handleInstallClick() {
		const prompt = getDeferredInstallPrompt();
		if (!prompt) return;
		await prompt.prompt();
		await prompt.userChoice;
		clearDeferredInstallPrompt();
	}

	return (
		<div className="space-y-4">
			{hasNativePrompt && (
				<div className="space-y-2">
					<Button type="button" onClick={handleInstallClick} className="w-full">
						Instalar agora
					</Button>
					<p className="text-center text-muted-foreground text-xs">
						ou siga o passo a passo abaixo
					</p>
				</div>
			)}

			<div className="grid grid-cols-2 gap-2">
				<Button
					type="button"
					variant={platform === "ios" ? "default" : "outline"}
					onClick={() => selectPlatform("ios")}
				>
					iPhone (iOS)
				</Button>
				<Button
					type="button"
					variant={platform === "android" ? "default" : "outline"}
					onClick={() => selectPlatform("android")}
				>
					Android
				</Button>
			</div>

			<div className="space-y-3">
				<div className="overflow-hidden rounded-lg border bg-muted">
					<img
						src={step.imageSrc}
						alt={step.title}
						className="mx-auto max-h-[55vh] w-auto object-contain"
					/>
				</div>

				<div className="flex gap-3">
					<span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary text-xs">
						{stepIndex + 1}
					</span>
					<div className="space-y-1">
						<p className="font-medium text-foreground text-sm">{step.title}</p>
						<p className="text-muted-foreground text-xs">{step.description}</p>
					</div>
				</div>

				<div className="flex items-center justify-between">
					<Button
						type="button"
						variant="outline"
						size="sm"
						disabled={isFirstStep}
						onClick={() => setStepIndex((index) => index - 1)}
					>
						Anterior
					</Button>
					<div className="flex gap-1.5">
						{steps.map((s, index) => (
							<span
								key={s.title}
								className={cn(
									"size-1.5 rounded-full",
									index === stepIndex ? "bg-primary" : "bg-muted-foreground/30",
								)}
							/>
						))}
					</div>
					<Button
						type="button"
						variant="outline"
						size="sm"
						disabled={isLastStep}
						onClick={() => setStepIndex((index) => index + 1)}
					>
						Próxima
					</Button>
				</div>
			</div>
		</div>
	);
}
