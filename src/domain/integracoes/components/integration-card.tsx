import { Link } from "@tanstack/react-router";
import { Settings } from "lucide-react";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";
import { Switch } from "#/shared/components/ui/switch";

type IntegrationCardProps = {
	integration: {
		id: string;
		title: string;
		description: string;
		imageUrl?: string;
	};
	status?: {
		label: string;
		variant: "default" | "secondary" | "outline";
	};
	/** Só integrações com um estado ativo/inativo (gateway de pagamento hoje). */
	toggle?: {
		checked: boolean;
		disabled?: boolean;
		onCheckedChange: (checked: boolean) => void;
	};
};

export const IntegrationCard = ({
	integration,
	status,
	toggle,
}: IntegrationCardProps) => {
	return (
		<Card className="h-full rounded-sm transition-colors hover:bg-accent/50">
			<CardHeader className="flex-row items-start justify-between gap-2 space-y-0 pb-2">
				{integration.imageUrl ? (
					<img
						src={integration.imageUrl}
						alt=""
						className="size-10 rounded-sm object-contain"
					/>
				) : (
					<div className="flex size-8 items-center justify-center rounded-sm bg-muted text-xs font-semibold text-muted-foreground">
						{integration.title.slice(0, 2).toUpperCase()}
					</div>
				)}
				<CardTitle className="text-base">{integration.title}</CardTitle>

				{status && (
					<Badge className="rounded-md" variant={status.variant}>
						{status.label}
					</Badge>
				)}
			</CardHeader>
			<CardContent className="max-h-50 h-full">
				<p className="text-sm text-muted-foreground">
					{integration.description}
				</p>
			</CardContent>
			<CardFooter className="">
				<div className="flex w-full items-center justify-between gap-2">
					<Button variant="outline">
						<Link
							to="/integracoes/$integrationId"
							params={{ integrationId: integration.id }}
						>
							<Settings className="h-4 w-4" />
						</Link>
					</Button>
					{toggle && (
						<Switch
							checked={toggle.checked}
							disabled={toggle.disabled}
							onCheckedChange={toggle.onCheckedChange}
							aria-label={
								toggle.checked ? "Desativar integração" : "Ativar integração"
							}
						/>
					)}
				</div>
			</CardFooter>
		</Card>
	);
};
