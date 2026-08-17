import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useSubscriptionPixChargeStatus } from "#/domain/assinaturas/hooks/use-assinaturas";
import { PixPaymentModal } from "#/shared/components/pix-payment-modal";

interface SubscriptionPaymentModalProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	pixChargeId: string | undefined;
	charge: { brCode: string; qrCodeImage: string } | undefined;
	planName: string;
	priceInCents: number;
}

export function SubscriptionPaymentModal({
	open,
	onOpenChange,
	pixChargeId,
	charge,
	planName,
	priceInCents,
}: SubscriptionPaymentModalProps) {
	const queryClient = useQueryClient();
	const chargeStatusQuery = useSubscriptionPixChargeStatus(pixChargeId, {
		enabled: open,
	});
	const isPaid = chargeStatusQuery.data?.status === "confirmed";

	// Confirmado: invalida a assinatura pra tela de configurações já exibir o
	// plano novo por trás do modal, e fecha sozinho depois de um instante
	// (mesmo padrão do modal de pagamento de solicitações).
	// biome-ignore lint/correctness/useExhaustiveDependencies: só deve rodar quando isPaid muda
	useEffect(() => {
		if (!isPaid) return;
		queryClient.invalidateQueries({ queryKey: ["my-subscription"] });
		const timeout = setTimeout(() => onOpenChange(false), 1500);
		return () => clearTimeout(timeout);
	}, [isPaid]);

	return (
		<PixPaymentModal
			open={open}
			onOpenChange={onOpenChange}
			title={`Assinar plano ${planName}`}
			valueInCents={priceInCents}
			status={isPaid ? "confirmed" : "pending"}
			qrCode={charge}
		/>
	);
}
