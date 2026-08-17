import { Check, Loader2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
	useActivateSubscription,
	useStartTrialSubscription,
} from "#/domain/assinaturas/hooks/use-assinaturas";
import type { activateSubscription } from "#/domain/assinaturas/server/activate-subscription";
import { useBenefitsCatalog } from "#/domain/planos/hooks/use-planos";
import type { listActivePlans } from "#/domain/planos/server/list-active-plans";
import { Button } from "#/shared/components/ui/button";
import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";
import { formatCentsToBRL } from "#/shared/components/ui/currency-input";
import { cn } from "#/shared/lib/utils";
import { SubscriptionPaymentModal } from "./subscription-payment-modal";

type Plan = Awaited<ReturnType<typeof listActivePlans>>[number];
type ActivationResult = Awaited<ReturnType<typeof activateSubscription>>;

const CYCLE_LABEL: Record<string, string> = {
	MONTHLY: "mês",
	QUARTERLY: "trimestre",
	SEMIANNUALLY: "semestre",
	ANNUALLY: "ano",
};

// Só bloqueia reseleção do próprio plano enquanto ele ainda está em vigor —
// se a assinatura expirou/venceu/foi cancelada, o member precisa poder
// selecionar o mesmo plano de novo pra renovar (senão fica travado pra
// sempre em "Plano atual" sem conseguir pagar de novo).
const BLOCKS_RESELECTION = new Set(["trial", "pending", "active"]);

interface PlansListProps {
	plans: Plan[];
	currentPlanName?: string | null;
	currentSubscriptionStatus?: string | null;
	isOnDefaultPlan: boolean;
	pendingPlanId?: string | null;
}

export function PlansList({
	plans,
	currentPlanName,
	currentSubscriptionStatus,
	isOnDefaultPlan,
	pendingPlanId,
}: PlansListProps) {
	const activateSubscription = useActivateSubscription();
	const startTrialSubscription = useStartTrialSubscription();
	const benefitsQuery = useBenefitsCatalog();
	const [paymentOpen, setPaymentOpen] = useState(false);
	const [paymentPlan, setPaymentPlan] = useState<Plan | null>(null);
	const [activation, setActivation] = useState<ActivationResult | null>(null);

	const recommended = plans[0];

	// Reordena só pra exibição — mantém o card de destaque na coluna do meio
	// do grid em vez de sempre no canto (a lógica de "qual é o recomendado"
	// continua sendo o primeiro por displayOrder).
	const displayPlans = (() => {
		if (!recommended) return plans;
		const rest = plans.filter((p) => p.id !== recommended.id);
		const middle = Math.floor(plans.length / 2);
		return [...rest.slice(0, middle), recommended, ...rest.slice(middle)];
	})();

	async function handleSubscribe(plan: Plan) {
		if (isOnDefaultPlan) {
			try {
				await startTrialSubscription.mutateAsync(plan.id);
				toast.success("Teste grátis iniciado.");
			} catch (error) {
				console.error(error);
				toast.error(
					error instanceof Error
						? error.message
						: "Erro ao iniciar teste grátis.",
				);
			}
			return;
		}

		try {
			const result = await activateSubscription.mutateAsync(plan.id);
			setPaymentPlan(plan);
			setActivation(result);
			setPaymentOpen(true);
		} catch (error) {
			console.error(error);
			toast.error(
				error instanceof Error ? error.message : "Erro ao iniciar assinatura.",
			);
		}
	}

	if (plans.length === 0) {
		return (
			<p className="text-sm text-muted-foreground">
				Nenhum plano disponível no momento.
			</p>
		);
	}

	return (
		<>
			<div className="space-y-4 pb-10">
				<div>
					<h2 className="text-xl font-semibold">
						{isOnDefaultPlan ? "Escolha seu plano" : "Alterar plano"}
					</h2>
					<p className="text-sm text-muted-foreground">
						{isOnDefaultPlan
							? "Selecione o plano ideal para o seu negócio"
							: "Troque para outro plano a qualquer momento"}
					</p>
				</div>

				<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{displayPlans.map((plan) => {
						const isRecommended = plan.id === recommended?.id;
						const isCurrent =
							plan.name === currentPlanName &&
							BLOCKS_RESELECTION.has(currentSubscriptionStatus ?? "");
						const isLoading =
							(activateSubscription.isPending &&
								activateSubscription.variables === plan.id) ||
							(startTrialSubscription.isPending &&
								startTrialSubscription.variables === plan.id);
						const isRenewal = plan.name === currentPlanName && !isCurrent;
						const isPendingPayment = plan.id === pendingPlanId;

						return (
							<Card
								key={plan.id}
								className={cn(
									"relative overflow-hidden rounded-sm border bg-linear-to-br from-neutral-50 via-neutral-100 transition-all duration-300 dark:from-neutral-950 dark:via-neutral-950 dark:to-neutral-800",
									isRecommended && "border-primary shadow-lg shadow-primary/30",
								)}
							>
								{isRecommended && (
									<>
										<div className="absolute top-4 right-4">
											<div className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
												Mais popular
											</div>
										</div>
										<div className="pointer-events-none absolute top-0 h-16 w-full bg-linear-to-b from-primary via-primary/50 to-transparent opacity-20" />
										<div className="-translate-x-1/2 absolute top-0 left-1/2 h-1 w-30 rounded-b-lg bg-primary shadow-lg shadow-primary/50" />
									</>
								)}
								<CardHeader>
									<CardTitle className="text-base">{plan.name}</CardTitle>
									{plan.description && (
										<p className="text-xs text-muted-foreground">
											{plan.description}
										</p>
									)}
								</CardHeader>
								<CardContent className="mt-0">
									<p className="text-2xl font-semibold">
										{formatCentsToBRL(plan.priceInCents)}
										<span className="text-sm font-normal text-muted-foreground">
											/{CYCLE_LABEL[plan.cycle] ?? plan.cycle}
										</span>
									</p>

									{benefitsQuery.data && benefitsQuery.data.length > 0 && (
										<ul className="mt-4 space-y-1.5 text-sm">
											{benefitsQuery.data.map((benefit) => {
												const has = plan.benefitIds.includes(benefit.id);
												return (
													<li
														key={benefit.id}
														className="flex items-center gap-2"
													>
														{has ? (
															<Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-500" />
														) : (
															<X className="h-4 w-4 shrink-0 text-destructive" />
														)}
														<span
															className={
																has ? undefined : "text-muted-foreground"
															}
														>
															{benefit.label}
														</span>
													</li>
												);
											})}
										</ul>
									)}

									<Button
										className="mt-4 w-full"
										disabled={
											isCurrent ||
											activateSubscription.isPending ||
											startTrialSubscription.isPending
										}
										onClick={() => handleSubscribe(plan)}
									>
										{isLoading ? (
											<>
												<Loader2 className="mr-2 h-4 w-4 animate-spin" />
												Aguarde...
											</>
										) : isCurrent ? (
											"Plano atual"
										) : isRenewal ? (
											"Renovar plano"
										) : isPendingPayment ? (
											"Pagamento pendente"
										) : isOnDefaultPlan ? (
											"Iniciar teste grátis"
										) : (
											"Trocar plano"
										)}
									</Button>
								</CardContent>
								<CardFooter />
							</Card>
						);
					})}
				</div>
			</div>

			<SubscriptionPaymentModal
				open={paymentOpen}
				onOpenChange={(nextOpen) => {
					setPaymentOpen(nextOpen);
					if (!nextOpen) {
						setPaymentPlan(null);
						setActivation(null);
					}
				}}
				pixChargeId={activation?.pixChargeId}
				charge={activation?.charge}
				planName={paymentPlan?.name ?? ""}
				priceInCents={paymentPlan?.priceInCents ?? 0}
			/>
		</>
	);
}
