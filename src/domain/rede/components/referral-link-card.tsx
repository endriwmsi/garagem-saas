import { IconCopy } from "@tabler/icons-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "#/shared/components/ui/button";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";
import { Input } from "#/shared/components/ui/input";
import { cn } from "#/shared/lib/utils";

interface ReferralLinkCardProps {
	referralCode: string;
	className?: string;
}

export function ReferralLinkCard({
	referralCode,
	className,
}: ReferralLinkCardProps) {
	const [origin] = useState(() =>
		typeof window === "undefined" ? "" : window.location.origin,
	);
	const referralLink = `${origin}/register?ref=${referralCode}`;

	async function handleCopy() {
		await navigator.clipboard.writeText(referralLink);
		toast.success("Link de indicação copiado.");
	}

	return (
		<Card className={cn("w-full gap-3 py-4", className)}>
			<CardHeader>
				<CardTitle className="text-sm">Seu link de indicação</CardTitle>
			</CardHeader>
			<CardContent className="space-y-2">
				<p className="text-xs text-muted-foreground">
					Compartilhe este link com seus parceiros. Ao se cadastrarem por ele,
					eles entram automaticamente na sua rede de indicação.
				</p>
				<div className="flex items-center gap-2">
					<Input readOnly value={referralLink} className="font-mono text-xs" />
					<Button
						type="button"
						variant="outline"
						size="icon"
						onClick={handleCopy}
						aria-label="Copiar link de indicação"
					>
						<IconCopy className="size-4" />
					</Button>
				</div>
				<p className="text-xs text-muted-foreground">
					Código de indicação:{" "}
					<span className="font-mono font-medium">{referralCode}</span>
				</p>
			</CardContent>
		</Card>
	);
}
