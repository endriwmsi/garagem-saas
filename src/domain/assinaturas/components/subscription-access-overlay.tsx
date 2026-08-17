import { Link } from "@tanstack/react-router";
import type { getMySubscriptionAccess } from "#/domain/assinaturas/server/get-subscription-access";
import { Button } from "#/shared/components/ui/button";

type SubscriptionRow = NonNullable<
	Awaited<ReturnType<typeof getMySubscriptionAccess>>["subscription"]
>;

interface StatusCopy {
	title: string;
	description: string;
	actionLabel: string;
}

const STATUS_COPY: Record<string, StatusCopy> = {
	none: {
		title: "Escolha um plano",
		description:
			"Você ainda não escolheu um plano. Escolha um plano para começar seu teste grátis e liberar o acesso completo à plataforma.",
		actionLabel: "Escolher plano",
	},
	trial: {
		title: "Teste grátis expirado",
		description:
			"Seu período de teste gratuito acabou. Assine um plano para continuar usando a plataforma.",
		actionLabel: "Assinar plano",
	},
	pending: {
		title: "Pagamento pendente",
		description:
			"Estamos aguardando a confirmação do pagamento da sua assinatura. Assim que for confirmado, seu acesso é liberado automaticamente.",
		actionLabel: "Ver pagamento",
	},
	past_due: {
		title: "Assinatura atrasada",
		description:
			"O pagamento da sua assinatura está atrasado. Regularize para continuar acessando a plataforma.",
		actionLabel: "Regularizar pagamento",
	},
	canceled: {
		title: "Assinatura cancelada",
		description:
			"Sua assinatura foi cancelada. Assine novamente para voltar a operar.",
		actionLabel: "Assinar novamente",
	},
	expired: {
		title: "Assinatura expirada",
		description: "Sua assinatura expirou. Renove o plano para voltar a operar.",
		actionLabel: "Renovar assinatura",
	},
};

interface SubscriptionAccessOverlayProps {
	subscription: SubscriptionRow | null;
}

// Bloqueio de acesso do layout `(dashboard)` (seção 2) — ver `route.tsx`.
// Texto varia por `subscription.status` (ou "none" se o member nunca teve
// nenhuma subscription, caso legado hoje raríssimo já que o cadastro sempre
// cria uma no plano padrão).
export function SubscriptionAccessOverlay({
	subscription,
}: SubscriptionAccessOverlayProps) {
	const copy =
		STATUS_COPY[subscription?.status ?? "none"] ?? STATUS_COPY.expired;

	return (
		<div className="absolute inset-0 z-50 flex items-center justify-center bg-background/60 p-8">
			<div className="max-w-md space-y-3 rounded-lg border bg-card p-6 text-center shadow-lg">
				<h2 className="text-lg font-semibold">{copy.title}</h2>
				<p className="text-sm text-muted-foreground">{copy.description}</p>
				<Button asChild>
					<Link to="/configuracoes">{copy.actionLabel}</Link>
				</Button>
			</div>
		</div>
	);
}
