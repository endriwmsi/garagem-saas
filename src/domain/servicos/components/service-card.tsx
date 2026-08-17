import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { UpgradeRequiredDialog } from "#/domain/assinaturas/components/upgrade-required-dialog";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";
import { formatCentsToBRL } from "#/shared/components/ui/currency-input";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from "#/shared/components/ui/dialog";
import { ShineBorder } from "#/shared/components/ui/shine-border";

type ServiceCardProps = {
	id: string;
	title: string;
	description: string | null;
	coverImageUrl: string | null;
	category: "consultas" | "servicos";
	priceInCents: number;
	// true quando o plano atual do member não cobre este serviço — troca o
	// botão "Solicitar" por um CTA de upgrade em vez de esconder o card.
	locked?: boolean;
	// Nomes dos planos que liberam este serviço, quando `locked` — exibidos no
	// CTA de upgrade. Vazio/undefined quando o serviço é aberto pra todo mundo.
	allowedPlanNames?: string[];
};

export function ServiceCard({
	id,
	title,
	description,
	coverImageUrl,
	category,
	priceInCents,
	locked = false,
	allowedPlanNames,
}: ServiceCardProps) {
	const [descriptionOpen, setDescriptionOpen] = useState(false);
	const [upgradeOpen, setUpgradeOpen] = useState(false);

	return (
		<Card key={id} className="flex flex-col overflow-hidden py-0 rounded-md">
			{coverImageUrl ? (
				<img src={coverImageUrl} alt="" className="h-36 w-full object-cover" />
			) : (
				<div className="flex h-36 w-full items-center justify-center bg-muted text-sm text-muted-foreground">
					Sem imagem
				</div>
			)}
			<CardHeader>
				<div className="flex items-start justify-between gap-2">
					<CardTitle>{title}</CardTitle>
					<Badge variant="outline" className="shrink-0">
						{category === "consultas" ? "Consulta" : "Serviço"}
					</Badge>
				</div>
				{description && (
					<CardDescription
						role="button"
						tabIndex={0}
						onClick={() => setDescriptionOpen(true)}
						onKeyDown={(e) => {
							if (e.key === "Enter" || e.key === " ") {
								e.preventDefault();
								setDescriptionOpen(true);
							}
						}}
						className="line-clamp-3 cursor-pointer hover:text-foreground hover:underline"
					>
						{description}
					</CardDescription>
				)}
			</CardHeader>
			<CardContent className="mt-auto">
				<p className="text-lg font-semibold">
					{formatCentsToBRL(priceInCents)}
				</p>
			</CardContent>
			<CardFooter className="pb-5">
				{locked ? (
					<div className="relative w-full overflow-hidden rounded-md">
						<Button
							type="button"
							variant="outline"
							className="w-full"
							onClick={() => setUpgradeOpen(true)}
						>
							Upgrade
						</Button>
						<ShineBorder
							duration={8}
							shineColor={["#39d59f", "#258362", "#8affd6"]}
							borderWidth={2}
						/>
					</div>
				) : (
					<Button asChild className="w-full">
						<Link to="/solicitacoes/nova" search={{ serviceId: id }}>
							Solicitar serviço
						</Link>
					</Button>
				)}
			</CardFooter>

			{description && (
				<Dialog open={descriptionOpen} onOpenChange={setDescriptionOpen}>
					<DialogContent>
						<DialogHeader>
							<DialogTitle>{title}</DialogTitle>
						</DialogHeader>
						<p className="whitespace-pre-wrap text-sm text-muted-foreground">
							{description}
						</p>
					</DialogContent>
				</Dialog>
			)}

			<UpgradeRequiredDialog
				open={upgradeOpen}
				onOpenChange={setUpgradeOpen}
				description={`O serviço "${title}" está disponível apenas para determinados planos.`}
				planNames={allowedPlanNames}
			/>
		</Card>
	);
}
