import { IconSparkles } from "@tabler/icons-react";
import { useState } from "react";
import {
	type OnboardingStep,
	PwaSetupModal,
} from "#/domain/onboarding/components/pwa-setup-modal";
import { Card, CardContent } from "#/shared/components/ui/card";
import { Button } from "../ui/button";
import { ShineBorder } from "../ui/shine-border";

const PROMO_CARD_STEPS: OnboardingStep[] = ["install", "notifications"];

export function NavPromoCard() {
	const [installModalOpen, setInstallModalOpen] = useState(false);

	return (
		<div className="px-2">
			<div className="relative overflow-hidden rounded-lg">
				<Card className="gap-2 rounded-lg bg-sidebar-accent/50 py-4 shadow-none">
					<CardContent className="flex flex-col gap-2 px-4 group-data-[collapsible=icon]:px-2">
						<div className="flex items-center gap-2">
							<IconSparkles className="size-4 text-primary" />
							<span className="font-semibold text-sidebar-foreground text-sm group-data-[collapsible=icon]:hidden group-data-[collapsible=icon]:px-0">
								Instale o App Abyo + Reative+
							</span>
						</div>
						<p className="text-muted-foreground text-xs group-data-[collapsible=icon]:hidden group-data-[collapsible=icon]:px-0">
							Nossa plataforma agora funciona como aplicativo. Mais agilidade no
							seu dia-a-dia!
						</p>
						<Button
							className="group-data-[collapsible=icon]:hidden group-data-[collapsible=icon]:px-0"
							size="sm"
							onClick={() => setInstallModalOpen(true)}
						>
							<span className="text-xs">Instalar App</span>
						</Button>
					</CardContent>
				</Card>
				<ShineBorder
					shineColor={["#39d59f", "#258362", "#8affd6"]}
					borderWidth={2}
				/>
			</div>
			<PwaSetupModal
				open={installModalOpen}
				onOpenChange={setInstallModalOpen}
				steps={PROMO_CARD_STEPS}
			/>
		</div>
	);
}
