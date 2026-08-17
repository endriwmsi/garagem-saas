import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { useMyPrices } from "#/domain/precos/hooks/use-precos";
import { ServiceCard } from "#/domain/servicos/components/service-card";
import { useActiveServices } from "#/domain/servicos/hooks/use-services";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Tabs, TabsList, TabsTrigger } from "#/shared/components/ui/tabs";

type CategoryFilter = "todos" | "servicos" | "consultas";

export const Route = createFileRoute("/(dashboard)/servicos/")({
	beforeLoad: ({ context }) => {
		if (context.user.accountType !== "member") {
			throw redirect({ to: "/dashboard" });
		}
	},
	head: () => ({
		meta: [
			{ title: "Catálogo de serviços — Abyo" },
			{
				name: "description",
				content: "Escolha um serviço para solicitar para seus clientes.",
			},
		],
	}),
	component: CatalogoPage,
});

function CatalogoPage() {
	const servicesQuery = useActiveServices();
	const pricesQuery = useMyPrices();
	const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("todos");

	const services = servicesQuery.data ?? [];
	const filteredServices =
		categoryFilter === "todos"
			? services
			: services.filter((service) => service.category === categoryFilter);

	return (
		<PageContainer>
			<PageHeader
				title="Catálogo de serviços"
				description="Escolha um serviço para solicitar para seus clientes."
			/>

			<Tabs
				value={categoryFilter}
				onValueChange={(value) => setCategoryFilter(value as CategoryFilter)}
			>
				<TabsList>
					<TabsTrigger value="todos">Todos</TabsTrigger>
					<TabsTrigger value="servicos">Serviço</TabsTrigger>
					<TabsTrigger value="consultas">Consulta</TabsTrigger>
				</TabsList>
			</Tabs>

			{filteredServices.length === 0 ? (
				<p className="text-sm text-muted-foreground">
					Nenhum serviço disponível no momento.
				</p>
			) : (
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
					{filteredServices.map((service) => {
						const priceInCents =
							pricesQuery.data?.find((price) => price.serviceId === service.id)
								?.costPriceInCents ?? service.basePriceInCents;

						return (
							<ServiceCard
								key={service.id}
								id={service.id}
								title={service.title}
								description={service.description}
								coverImageUrl={service.coverImageUrl}
								category={service.category}
								priceInCents={priceInCents}
								locked={!service.allowedForMyPlan}
								allowedPlanNames={service.allowedPlanNames}
							/>
						);
					})}
				</div>
			)}
		</PageContainer>
	);
}
