import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMySubscription } from "#/domain/assinaturas/hooks/use-assinaturas";
import { NetworkPriceTable } from "#/domain/precos/components/network-price-table";
import {
	useReferralPrices,
	useSetReferralCost,
} from "#/domain/precos/hooks/use-precos";
import { NetworkTree } from "#/domain/rede/components/network-tree";
import { referralColumns } from "#/domain/rede/components/referral-columns";
import { ReferralLinkCard } from "#/domain/rede/components/referral-link-card";
import { useMyNetwork } from "#/domain/rede/hooks/use-rede";
import { useActiveServices } from "#/domain/servicos/hooks/use-services";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";
import { DataTable } from "#/shared/components/ui/data-table";

// Só member acessa (seats têm a visão completa em `/rede`). O gate de
// assinatura em dia já vive no layout `(dashboard)` (blur + inert sobre toda
// a tela quando vencida) — aqui só evitamos disparar a query enquanto
// bloqueado; `getMyNetwork` também recusa no servidor como segunda barreira.
export const Route = createFileRoute("/(dashboard)/minha-rede/")({
	head: () => ({
		meta: [
			{ title: "Minha rede — Abyo" },
			{
				name: "description",
				content: "Seu link de indicação, sua rede e seus indicados.",
			},
		],
	}),
	component: IndicacoesPage,
});

function IndicacoesPage() {
	const { user, subscriptionAccess } = Route.useRouteContext();
	const allowed = subscriptionAccess?.allowed ?? true;
	const networkQuery = useMyNetwork({ enabled: allowed });
	const servicesQuery = useActiveServices();
	const subscriptionQuery = useMySubscription();
	const canManageReferralPricing =
		subscriptionQuery.data?.plan.allowsReferralPricing ?? false;
	const allowedServices = (servicesQuery.data ?? []).filter(
		(service) => service.allowedForMyPlan,
	);
	const [serviceId, setServiceId] = useState<string | undefined>();

	useEffect(() => {
		if (serviceId || allowedServices.length === 0) return;
		setServiceId(allowedServices[0].id);
	}, [serviceId, allowedServices]);

	const pricesQuery = useReferralPrices(allowed ? serviceId : undefined);
	const setReferralCost = useSetReferralCost();

	return (
		<PageContainer>
			<PageHeader
				title="Indicações"
				description="Compartilhe seu link, acompanhe sua rede e seus indicados."
			/>

			<ReferralLinkCard referralCode={user.referralCode} />

			<Card>
				<CardHeader>
					<CardTitle>Minha rede</CardTitle>
				</CardHeader>
				<CardContent>
					<NetworkTree
						nodes={networkQuery.data?.tree ?? []}
						emptyMessage="Você ainda não tem indicados."
					/>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Meus indicados</CardTitle>
				</CardHeader>
				<CardContent>
					<DataTable
						columns={referralColumns}
						data={networkQuery.data?.referrals ?? []}
						emptyMessage="Você ainda não tem indicados."
					/>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Preço dos meus indicados diretos</CardTitle>
				</CardHeader>
				<CardContent>
					<NetworkPriceTable
						key={serviceId}
						services={allowedServices}
						serviceId={serviceId}
						onServiceChange={setServiceId}
						rows={pricesQuery.data}
						isLoading={pricesQuery.isLoading}
						error={pricesQuery.error}
						emptyMessage="Você ainda não tem indicados diretos."
						editableField="cost"
						locked={!canManageReferralPricing}
						onSaveOne={async (userId, _field, costPriceInCents) => {
							const result = await setReferralCost.mutateAsync({
								userIds: [userId],
								serviceId: serviceId as string,
								costPriceInCents,
							});
							if (!result) {
								throw new Error("Sem resposta do servidor. Tente novamente.");
							}
							if (result.failed.length > 0)
								throw new Error(result.failed[0].reason);
						}}
						onSaveBulk={(userIds, _field, costPriceInCents) =>
							setReferralCost.mutateAsync({
								userIds,
								serviceId: serviceId as string,
								costPriceInCents,
							})
						}
					/>
				</CardContent>
			</Card>
		</PageContainer>
	);
}
