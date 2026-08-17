import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { NetworkPriceTable } from "#/domain/precos/components/network-price-table";
import {
	useNetworkPrices,
	useSetNetworkCost,
	useSetNetworkPrices,
} from "#/domain/precos/hooks/use-precos";
import { NetworkTree } from "#/domain/rede/components/network-tree";
import { useFullNetwork } from "#/domain/rede/hooks/use-rede";
import { useServices } from "#/domain/servicos/hooks/use-services";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";

// Árvore completa da instalação — todo usuário e quem cada um indicou
// (`rede:read`, checado em `getFullNetwork`). Diferente de `/indicacoes`
// (member-facing, escopado à própria rede).
export const Route = createFileRoute("/(dashboard)/(admin)/gerenciar-rede/")({
	head: () => ({
		meta: [
			{ title: "Rede de Indicações — Abyo" },
			{
				name: "description",
				content: "Árvore completa de indicações de todos os usuários.",
			},
		],
	}),
	component: RedePage,
});

function RedePage() {
	const networkQuery = useFullNetwork();
	const servicesQuery = useServices();
	const [serviceId, setServiceId] = useState<string | undefined>();

	useEffect(() => {
		if (serviceId || !servicesQuery.data?.length) return;
		setServiceId(servicesQuery.data[0].id);
	}, [serviceId, servicesQuery.data]);

	const pricesQuery = useNetworkPrices(serviceId);
	const setNetworkPrices = useSetNetworkPrices();
	const setNetworkCost = useSetNetworkCost();

	return (
		<PageContainer>
			<PageHeader
				title="Rede de Indicações"
				description={
					networkQuery.data
						? `${networkQuery.data.total} usuário(s) na instalação.`
						: "Árvore completa de indicações de todos os usuários."
				}
			/>

			<Card>
				<CardContent>
					<NetworkTree
						nodes={networkQuery.data?.tree ?? []}
						emptyMessage="Nenhum usuário encontrado."
					/>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Preços de custo e revenda</CardTitle>
				</CardHeader>
				<CardContent>
					<NetworkPriceTable
						key={serviceId}
						services={servicesQuery.data ?? []}
						serviceId={serviceId}
						onServiceChange={setServiceId}
						rows={pricesQuery.data}
						isLoading={pricesQuery.isLoading}
						error={pricesQuery.error}
						emptyMessage="Nenhum member encontrado."
						editableField="both"
						onSaveOne={async (userId, field, valueInCents) => {
							const result =
								field === "cost"
									? await setNetworkCost.mutateAsync({
											userIds: [userId],
											serviceId: serviceId as string,
											costPriceInCents: valueInCents,
										})
									: await setNetworkPrices.mutateAsync({
											userIds: [userId],
											serviceId: serviceId as string,
											resalePriceInCents: valueInCents,
										});
							if (!result) {
								throw new Error("Sem resposta do servidor. Tente novamente.");
							}
							if (result.failed.length > 0)
								throw new Error(result.failed[0].reason);
						}}
						onSaveBulk={(userIds, field, valueInCents) =>
							field === "cost"
								? setNetworkCost.mutateAsync({
										userIds,
										serviceId: serviceId as string,
										costPriceInCents: valueInCents,
									})
								: setNetworkPrices.mutateAsync({
										userIds,
										serviceId: serviceId as string,
										resalePriceInCents: valueInCents,
									})
						}
					/>
				</CardContent>
			</Card>
		</PageContainer>
	);
}
