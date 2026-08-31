import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, TriangleAlert } from "lucide-react";
import { INTEGRATIONS_CATALOG } from "#/domain/integracoes/lib/catalog";
import { ConfigStatusPanel } from "#/domain/whatsapp/components/config-status-panel";
import { EvolutionConfigForm } from "#/domain/whatsapp/components/evolution-config-form";
import { MetaCloudConfigForm } from "#/domain/whatsapp/components/meta-cloud-config-form";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Card, CardContent } from "#/shared/components/ui/card";

export const Route = createFileRoute(
	"/(dashboard)/integracoes/$integrationId/",
)({
	loader: ({ params }) => {
		const entry = INTEGRATIONS_CATALOG.find(
			(e) => e.id === params.integrationId,
		);
		if (!entry) throw notFound();
		return entry;
	},
	head: ({ loaderData }) => ({
		meta: [{ title: `${loaderData?.title ?? "Integração"} — Garagem SaaS` }],
	}),
	component: IntegrationDetailPage,
});

function IntegrationDetailPage() {
	const entry = Route.useLoaderData();

	return (
		<PageContainer className="max-w-2xl">
			<Link
				to="/integracoes"
				className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
			>
				<ArrowLeft className="size-4" />
				Voltar
			</Link>

			<PageHeader title={entry.title} description={entry.description} />

			<Card className="border-amber-500/40 bg-amber-500/5">
				<CardContent className="flex items-start gap-2 pt-4 text-sm">
					<TriangleAlert className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-500" />
					<p>{entry.risk}</p>
				</CardContent>
			</Card>

			{entry.provider === "meta_cloud" ? (
				<MetaCloudConfigForm />
			) : (
				<EvolutionConfigForm />
			)}

			<ConfigStatusPanel provider={entry.provider} />
		</PageContainer>
	);
}
