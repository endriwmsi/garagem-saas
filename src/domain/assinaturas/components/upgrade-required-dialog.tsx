import { Link } from "@tanstack/react-router";
import { Crown, Layers, TrendingUp, Zap } from "lucide-react";
import type { ComponentType } from "react";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogTitle,
} from "#/shared/components/ui/dialog";

type Benefit = {
	icon: ComponentType<{ className?: string }>;
	label: string;
	description: string;
};

const DEFAULT_BENEFITS: Benefit[] = [
	{
		icon: Layers,
		label: "Catálogo completo",
		description: "Solicite e revenda serviços exclusivos de planos maiores.",
	},
	{
		icon: TrendingUp,
		label: "Mais margem na rede",
		description: "Defina o preço de custo dos seus indicados diretos.",
	},
	{
		icon: Zap,
		label: "Liberado na hora",
		description: "O upgrade vale assim que o pagamento é confirmado.",
	},
];

// CTA genérico de "isso é de outro plano" — reusado onde quer que um recurso
// fique bloqueado pelo plano atual do member (catálogo de serviços, gestão
// de preço de rede). Sempre manda pra aba de assinatura de `/configuracoes`.
export function UpgradeRequiredDialog({
	open,
	onOpenChange,
	description,
	title = "Isso é de outro plano",
	benefits = DEFAULT_BENEFITS,
	planNames,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	description: string;
	title?: string;
	benefits?: Benefit[];
	// Nomes dos planos que liberam o recurso — quando presente, exibido como
	// badges logo abaixo da descrição.
	planNames?: string[];
}) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent
				showCloseButton={false}
				className="grid-cols-1 gap-0 overflow-hidden p-0 sm:max-w-xl sm:grid-cols-5"
			>
				<div className="relative col-span-2 hidden h-full min-h-40 items-center justify-center overflow-hidden bg-linear-to-br from-primary via-primary/80 to-emerald-900 sm:flex dark:to-black">
					<div
						aria-hidden
						className="absolute inset-0 opacity-25 mix-blend-overlay"
						style={{
							backgroundImage:
								"radial-gradient(circle, white 1px, transparent 1px)",
							backgroundSize: "14px 14px",
						}}
					/>
					<div
						aria-hidden
						className="absolute -top-10 -right-10 size-40 rounded-full bg-white/20 blur-3xl"
					/>
					<div
						aria-hidden
						className="absolute -bottom-14 -left-10 size-48 rounded-full bg-black/20 blur-3xl"
					/>
					<div className="relative flex size-20 items-center justify-center rounded-full bg-white/15 shadow-[0_0_60px_rgba(255,255,255,0.35)] ring-1 ring-white/40 backdrop-blur-sm">
						<Crown className="size-9 text-white drop-shadow-sm" />
					</div>
				</div>

				<div className="col-span-3 flex flex-col gap-5 p-6">
					<div className="space-y-1.5">
						<DialogTitle className="text-xl leading-tight font-bold tracking-tight">
							{title}
						</DialogTitle>
						<p className="text-sm text-muted-foreground">{description}</p>
						{planNames && planNames.length > 0 && (
							<div className="flex flex-wrap gap-1.5 pt-0.5">
								{planNames.map((planName) => (
									<Badge
										key={planName}
										variant="secondary"
										className="rounded-md border border-primary text-sm font-medium bg-primary/60"
									>
										{planName}
									</Badge>
								))}
							</div>
						)}
					</div>

					<div className="space-y-2.5">
						{benefits.map((benefit) => (
							<div
								key={benefit.label}
								className="flex items-start gap-3 rounded-lg border bg-muted/40 p-3"
							>
								<div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
									<benefit.icon className="size-4" />
								</div>
								<div className="space-y-0.5">
									<p className="text-sm font-semibold leading-none">
										{benefit.label}
									</p>
									<p className="text-xs text-muted-foreground">
										{benefit.description}
									</p>
								</div>
							</div>
						))}
					</div>

					<div className="flex flex-col gap-2 pt-1">
						<div className="relative overflow-hidden rounded-md">
							<Button asChild size="lg" className="w-full">
								<Link to="/configuracoes" search={{ tab: "assinatura" }}>
									Ver planos disponíveis
								</Link>
							</Button>
						</div>
						<DialogClose asChild>
							<Button type="button" variant="ghost" className="w-full">
								Agora não
							</Button>
						</DialogClose>
					</div>
				</div>
			</DialogContent>
		</Dialog>
	);
}
