import type { getMySubscription } from "#/domain/assinaturas/server/get-my-subscription";
import { Badge } from "#/shared/components/ui/badge";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";
import { Progress } from "#/shared/components/ui/progress";

type SubscriptionRow = NonNullable<
	Awaited<ReturnType<typeof getMySubscription>>
>;

const STATUS_CONFIG: Record<
	string,
	{
		label: string;
		variant: "default" | "secondary" | "destructive" | "outline";
	}
> = {
	trial: { label: "Período de teste", variant: "secondary" },
	pending: { label: "Aguardando pagamento", variant: "outline" },
	active: { label: "Ativa", variant: "default" },
	past_due: { label: "Atrasada", variant: "destructive" },
	canceled: { label: "Cancelada", variant: "destructive" },
	expired: { label: "Expirada", variant: "destructive" },
};

const CYCLE_LABEL: Record<string, string> = {
	MONTHLY: "Mensal",
	QUARTERLY: "Trimestral",
	SEMIANNUALLY: "Semestral",
	ANNUALLY: "Anual",
};

function getPeriodProgress(start: Date | null, end: Date | null) {
	if (!start || !end) return null;
	const now = Date.now();
	const total = end.getTime() - start.getTime();
	const elapsed = now - start.getTime();
	const percent = Math.min(100, Math.max(0, (elapsed / total) * 100));
	const daysLeft = Math.max(0, Math.ceil((end.getTime() - now) / 86400000));
	return { percent, daysLeft };
}

interface SubscriptionStatusProps {
	subscription: SubscriptionRow;
}

export function SubscriptionStatus({
	subscription: row,
}: SubscriptionStatusProps) {
	const { subscription, plan, pendingPlanName } = row;
	const statusConfig =
		STATUS_CONFIG[subscription.status] ?? STATUS_CONFIG.canceled;

	const isTrial = subscription.status === "trial";
	// Cancelada ainda pode estar dentro do período contratado (ver
	// `getSubscriptionAccess`) — cancelou em trial usa `trialExpiresAt`
	// (currentPeriodEnd fica null nesse caso), cancelou período pago usa
	// `currentPeriodEnd` normalmente.
	const wasTrialWhenCanceled =
		subscription.status === "canceled" && !subscription.currentPeriodEnd;
	const progress =
		isTrial || wasTrialWhenCanceled
			? getPeriodProgress(subscription.startDate, subscription.trialExpiresAt)
			: getPeriodProgress(
					subscription.currentPeriodStart,
					subscription.currentPeriodEnd,
				);

	return (
		<Card className="rounded-sm border border-t-3 bg-linear-to-br from-neutral-50 via-neutral-100 to-neutral-200 dark:from-neutral-950 dark:via-neutral-950 dark:to-neutral-800">
			<CardHeader className="flex flex-row items-center justify-between pb-2">
				<div className="flex flex-wrap items-center gap-2 xl:gap-4">
					<CardTitle className="xl:text-lg">Resumo da assinatura</CardTitle>
					<Badge
						variant="secondary"
						className="border bg-linear-to-br from-neutral-50 to-neutral-200 text-xs shadow dark:from-neutral-800 dark:to-neutral-950"
					>
						<p className="font-semibold">{plan.name}</p>
					</Badge>
					<Badge variant="outline" className="text-xs">
						{CYCLE_LABEL[plan.cycle] ?? plan.cycle}
					</Badge>
				</div>
				<Badge variant={statusConfig.variant}>{statusConfig.label}</Badge>
			</CardHeader>

			<CardContent className="space-y-4">
				{plan.description && (
					<p className="text-sm text-muted-foreground">{plan.description}</p>
				)}

				{pendingPlanName && (
					<p className="text-sm text-amber-600 dark:text-amber-500">
						Pagamento pendente para migrar pro plano {pendingPlanName} — assim
						que confirmado, a troca é aplicada automaticamente e o acesso atual
						não é perdido enquanto isso.
					</p>
				)}

				{progress && (
					<div className="space-y-1">
						<div className="flex justify-between text-xs text-muted-foreground">
							<span>{isTrial ? "Período de teste" : "Período atual"}</span>
							<span>
								{progress.daysLeft > 0
									? `${progress.daysLeft} dia${progress.daysLeft !== 1 ? "s" : ""} restante${progress.daysLeft !== 1 ? "s" : ""}`
									: "Período encerrado"}
							</span>
						</div>
						<Progress value={progress.percent} className="h-1.5" />
					</div>
				)}

				<div className="w-full justify-between flex flex-wrap gap-x-8 gap-y-2 text-sm">
					{isTrial && subscription.trialExpiresAt && (
						<div>
							<p className="text-muted-foreground">Teste expira em</p>
							<p className="font-medium">
								{subscription.trialExpiresAt.toLocaleDateString("pt-BR")}
							</p>
						</div>
					)}
					{subscription.status === "canceled" &&
						(subscription.currentPeriodEnd ?? subscription.trialExpiresAt) && (
							<div>
								<p className="text-muted-foreground">Acesso até</p>
								<p className="font-medium">
									{(
										subscription.currentPeriodEnd ?? subscription.trialExpiresAt
									)?.toLocaleDateString("pt-BR")}
								</p>
							</div>
						)}
					{!isTrial &&
						subscription.status !== "canceled" &&
						subscription.currentPeriodEnd && (
							<div>
								<p className="text-muted-foreground">Próxima renovação</p>
								<p className="font-medium">
									{subscription.currentPeriodEnd.toLocaleDateString("pt-BR")}
								</p>
							</div>
						)}
					{subscription.canceledAt && (
						<div>
							<p className="text-muted-foreground">Cancelada em</p>
							<p className="font-medium">
								{subscription.canceledAt.toLocaleDateString("pt-BR")}
							</p>
						</div>
					)}
				</div>
			</CardContent>
		</Card>
	);
}
