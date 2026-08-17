import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { GatewayConfigForm } from "#/domain/gateways/components/gateway-config-form";
import { getIntegrationDefinition } from "#/domain/integracoes/lib/catalog";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Button } from "#/shared/components/ui/button";

export const Route = createFileRoute(
	"/(dashboard)/(admin)/integracoes/$integrationId/",
)({
	loader: ({ params }) => {
		const integration = getIntegrationDefinition(params.integrationId);
		if (!integration) throw notFound();
		return { integration };
	},
	head: ({ loaderData }) => ({
		meta: [{ title: `${loaderData?.integration.title} — Integrações — Abyo` }],
	}),
	component: IntegrationDetailPage,
});

function IntegrationDetailPage() {
	const { integration } = Route.useLoaderData();

	return (
		<PageContainer>
			<PageHeader
				title={integration.title}
				description={integration.description}
				actions={
					<Button variant="outline" asChild>
						<Link to="/integracoes">Voltar</Link>
					</Button>
				}
			/>

			{integration.kind === "payment_gateway" && (
				<GatewayConfigForm provider={integration.id as "woovi" | "asaas"} />
			)}
		</PageContainer>
	);
}
