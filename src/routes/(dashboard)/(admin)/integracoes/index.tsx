import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import {
	useActivateGatewayConfig,
	useDeactivateGatewayConfig,
	useGatewayConfigs,
} from "#/domain/gateways/hooks/use-gateways";
import { IntegrationCard } from "#/domain/integracoes/components/integration-card";
import { INTEGRATIONS_CATALOG } from "#/domain/integracoes/lib/catalog";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";

export const Route = createFileRoute("/(dashboard)/(admin)/integracoes/")({
	head: () => ({
		meta: [
			{ title: "Integrações — Abyo" },
			{
				name: "description",
				content: "Gateways de pagamento e outras integrações da instalação.",
			},
		],
	}),
	component: IntegracoesPage,
});

function IntegracoesPage() {
	const gatewayConfigsQuery = useGatewayConfigs();
	const activateGateway = useActivateGatewayConfig();
	const deactivateGateway = useDeactivateGatewayConfig();

	const categories = Array.from(
		new Set(INTEGRATIONS_CATALOG.map((i) => i.category)),
	);

	function statusFor(
		id: string,
		kind: string,
	):
		| { label: string; variant: "outline" | "default" | "secondary" }
		| undefined {
		if (kind !== "payment_gateway") return undefined;
		const config = gatewayConfigsQuery.data?.find((c) => c.provider === id);
		if (!config)
			return { label: "Não configurado", variant: "outline" as const };
		if (config.active) return { label: "Ativo", variant: "default" as const };
		return { label: "Configurado, inativo", variant: "secondary" as const };
	}

	// Switch do card ativa/desativa direto — ativar um gateway já desativa
	// automaticamente o outro (`activate-gateway-config.ts`, mesma regra de
	// "só um por vez" reforçada por índice único parcial no banco).
	function toggleFor(id: "woovi" | "asaas", kind: string) {
		if (kind !== "payment_gateway") return undefined;
		const config = gatewayConfigsQuery.data?.find((c) => c.provider === id);
		const pending = activateGateway.isPending || deactivateGateway.isPending;
		return {
			checked: config?.active ?? false,
			disabled: pending || (!config?.active && !config?.lastTestOk),
			onCheckedChange: async (checked: boolean) => {
				try {
					if (checked) {
						await activateGateway.mutateAsync(id);
						toast.success("Gateway ativado.");
					} else {
						await deactivateGateway.mutateAsync(id);
						toast.success("Gateway desativado.");
					}
				} catch (error) {
					toast.error(
						error instanceof Error ? error.message : "Falha ao atualizar.",
					);
				}
			},
		};
	}

	return (
		<PageContainer>
			<PageHeader
				title="Integrações"
				description="Conecte gateways de pagamento e outros serviços externos usando as próprias chaves da sua instalação."
			/>

			<div className="space-y-8">
				{categories.map((category) => (
					<section key={category} className="space-y-3">
						<h2 className="text-sm font-medium text-muted-foreground">
							{category}
						</h2>
						<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
							{INTEGRATIONS_CATALOG.filter((i) => i.category === category).map(
								(integration) => {
									const status = statusFor(integration.id, integration.kind);
									const toggle = toggleFor(
										integration.id as "woovi" | "asaas",
										integration.kind,
									);
									return (
										<IntegrationCard
											key={integration.id}
											integration={integration}
											status={status}
											toggle={toggle}
										/>
									);
								},
							)}
						</div>
					</section>
				))}
			</div>
		</PageContainer>
	);
}
