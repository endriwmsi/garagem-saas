import { createFileRoute } from "@tanstack/react-router";
import { hasPermission } from "#/core/auth/permissions";
import { useMySubscription } from "#/domain/assinaturas/hooks/use-assinaturas";
import { CancelSubscriptionButton } from "#/domain/dashboard/components/settings/cancel-subscription-button";
import { InstanceSettingsCard } from "#/domain/dashboard/components/settings/instance-settings-card";
import { PlansList } from "#/domain/dashboard/components/settings/plans-list";
import { ProfileOverview } from "#/domain/dashboard/components/settings/profile-overview";
import { SubscriptionStatus } from "#/domain/dashboard/components/settings/subscription-status";
import { useInstanceSettings } from "#/domain/dashboard/hooks/use-configuracoes";
import { configuracoesSearchSchema } from "#/domain/dashboard/schemas/configuracoes";
import { useActivePlans } from "#/domain/planos/hooks/use-planos";
import { useMyPermissions } from "#/domain/roles/hooks/use-roles";

export const Route = createFileRoute("/(dashboard)/configuracoes/")({
	validateSearch: configuracoesSearchSchema,
	head: () => ({
		meta: [
			{ title: "Configurações — Abyo" },
			{
				name: "description",
				content: "Perfil, assinatura e preferências da sua conta.",
			},
		],
	}),
	component: ConfiguracoesPage,
});

function ConfiguracoesPage() {
	const { user } = Route.useRouteContext();
	const { tab } = Route.useSearch();
	const isMember = user.accountType === "member";

	const subscriptionQuery = useMySubscription();
	const plansQuery = useActivePlans();
	const permissionsQuery = useMyPermissions();

	const canManageInstance = Boolean(
		permissionsQuery.data?.isOwner ||
			hasPermission(permissionsQuery.data?.permissions, "configuracoes:manage"),
	);
	const instanceSettingsQuery = useInstanceSettings(canManageInstance);

	const subscription = subscriptionQuery.data ?? null;
	const isOnDefaultPlan = subscription?.plan.isDefault ?? true;
	const isPaidActive =
		subscription?.subscription.status === "active" && !isOnDefaultPlan;
	const canCancel =
		isPaidActive || subscription?.subscription.status === "trial";

	const subscriptionContent = !isMember ? (
		<p className="text-sm text-muted-foreground">
			Seats não possuem assinatura própria — apenas members.
		</p>
	) : (
		<div className="space-y-6">
			{subscription && !isOnDefaultPlan && (
				<SubscriptionStatus subscription={subscription} />
			)}
			<PlansList
				plans={plansQuery.data ?? []}
				currentPlanName={
					isOnDefaultPlan ? null : (subscription?.plan.name ?? null)
				}
				currentSubscriptionStatus={
					isOnDefaultPlan ? null : (subscription?.subscription.status ?? null)
				}
				isOnDefaultPlan={isOnDefaultPlan}
				pendingPlanId={subscription?.subscription.pendingPlanId ?? null}
			/>
			{canCancel && (
				<div className="flex justify-end">
					<CancelSubscriptionButton />
				</div>
			)}
		</div>
	);

	const installationContent =
		canManageInstance && !instanceSettingsQuery.isPending ? (
			<InstanceSettingsCard
				trialDurationDays={instanceSettingsQuery.data?.trialDurationDays ?? 7}
			/>
		) : undefined;

	return (
		<ProfileOverview
			user={user}
			defaultTab={tab}
			isSubscriptionActive={isPaidActive ?? false}
			subscriptionContent={subscriptionContent}
			installationContent={installationContent}
		/>
	);
}
