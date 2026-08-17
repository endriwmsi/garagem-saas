import { Check, CircleCheck, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from "#/shared/components/ui/dialog";
import { cn } from "#/shared/lib/utils";

export type PixChargeUiStatus = "pending" | "confirmed" | "expired";

// Mesma paleta usada nos badges de status de pagamento das tabelas
// (`envio-columns.tsx`) — mantém a linguagem visual de cor-por-status
// consistente entre a tabela e o modal de pagamento.
const STATUS_BADGE_CLASSNAME: Record<PixChargeUiStatus, string> = {
	pending:
		"border-amber-200/60 bg-amber-50/50 text-amber-700 dark:border-amber-900/30 dark:bg-amber-950/20 dark:text-amber-400",
	confirmed:
		"border-emerald-200/60 bg-emerald-50/50 text-emerald-700 dark:border-emerald-900/30 dark:bg-emerald-950/20 dark:text-emerald-400",
	expired:
		"border-red-200/60 bg-red-50/50 text-red-700 dark:border-red-900/30 dark:bg-red-950/20 dark:text-red-400",
};

const STATUS_LABEL: Record<PixChargeUiStatus, string> = {
	pending: "Aguardando",
	confirmed: "Confirmado",
	expired: "Expirado",
};

interface PixPaymentModalProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	/** Ex.: nome do plano, ou "3 solicitações" — contexto abaixo do título. */
	description?: string;
	valueInCents: number;
	status: PixChargeUiStatus;
	qrCode: { brCode: string; qrCodeImage: string } | null | undefined;
}

function formatCurrency(cents: number) {
	return (cents / 100).toLocaleString("pt-BR", {
		style: "currency",
		currency: "BRL",
	});
}

/**
 * Modal de cobrança PIX reutilizado por qualquer fluxo de pagamento avulso
 * (solicitações, assinatura) — só apresentação; cada chamador mantém o
 * próprio polling de status e efeito de confirmação (query/domínio
 * diferentes em cada caso), só repassando `status` já resolvido.
 */
export function PixPaymentModal({
	open,
	onOpenChange,
	title,
	description,
	valueInCents,
	status,
	qrCode,
}: PixPaymentModalProps) {
	const [copied, setCopied] = useState(false);
	const isConfirmed = status === "confirmed";

	function handleCopy() {
		if (!qrCode) return;
		navigator.clipboard.writeText(qrCode.brCode);
		setCopied(true);
		toast.success("Código copiado.");
		setTimeout(() => setCopied(false), 2000);
	}

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="overflow-hidden p-0 sm:max-w-sm">
				<div className="space-y-4 p-6">
					<DialogHeader>
						<DialogTitle>{title}</DialogTitle>
						{description && (
							<p className="text-sm text-muted-foreground">{description}</p>
						)}
					</DialogHeader>

					<div className="flex items-center justify-between rounded-md border bg-muted/40 px-4 py-3">
						<div>
							<p className="text-xs text-muted-foreground">Valor</p>
							<p className="text-xl font-semibold">
								{formatCurrency(valueInCents)}
							</p>
						</div>
						<div className="flex flex-col items-end gap-1">
							<p className="text-xs text-muted-foreground">Status</p>
							<Badge
								variant="outline"
								className={cn("rounded-md", STATUS_BADGE_CLASSNAME[status])}
							>
								{STATUS_LABEL[status]}
							</Badge>
						</div>
					</div>

					{isConfirmed ? (
						<div className="flex flex-col items-center gap-2 py-6 text-center">
							<CircleCheck className="size-12 text-emerald-600 dark:text-emerald-500" />
							<p className="text-sm font-medium">Pagamento confirmado.</p>
						</div>
					) : (
						qrCode && (
							<>
								<div className="mx-auto w-fit rounded-lg border bg-white p-3">
									<img
										src={qrCode.qrCodeImage}
										alt="QR Code PIX"
										className="size-48"
									/>
								</div>

								<div className="space-y-1.5">
									<p className="text-xs font-medium text-muted-foreground">
										PIX copia e cola
									</p>
									<div className="flex items-center gap-2">
										<p className="max-w-72.5 flex-1 truncate rounded-md border bg-muted px-2 py-1.5 font-mono text-xs">
											{qrCode.brCode}
										</p>
										<Button
											type="button"
											variant="outline"
											size="sm"
											onClick={handleCopy}
										>
											{copied ? (
												<Check className="size-4" />
											) : (
												<Copy className="size-4" />
											)}
										</Button>
									</div>
								</div>

								<p className="text-center text-xs text-muted-foreground">
									Escaneie o QR code ou copie o código acima no app do seu
									banco. O status muda automaticamente assim que o pagamento for
									confirmado.
								</p>
							</>
						)
					)}
				</div>
			</DialogContent>
		</Dialog>
	);
}
