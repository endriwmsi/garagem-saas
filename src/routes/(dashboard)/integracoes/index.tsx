import { createFileRoute, Link } from "@tanstack/react-router";
import { INTEGRATIONS_CATALOG } from "#/domain/integracoes/lib/catalog";
import { useWhatsAppConfigStatus } from "#/domain/whatsapp/hooks/use-whatsapp";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Badge } from "#/shared/components/ui/badge";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";

export const Route = createFileRoute("/(dashboard)/integracoes/")({
	head: () => ({
		meta: [
			{ title: "Integrações — Garagem SaaS" },
			{
				name: "description",
				content: "Configure os provedores de mensageria da instalação.",
			},
		],
	}),
	component: IntegracoesPage,
});

function IntegracoesPage() {
	const statusQuery = useWhatsAppConfigStatus();

	const categories = [...new Set(INTEGRATIONS_CATALOG.map((e) => e.category))];

	return (
		<PageContainer>
			<PageHeader
				title="Integrações"
				description="Configure os provedores de mensageria da instalação."
			/>

			{categories.map((category) => (
				<div key={category} className="space-y-3">
					<h2 className="text-sm font-medium text-muted-foreground">
						{category}
					</h2>
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
						{INTEGRATIONS_CATALOG.filter((e) => e.category === category).map(
							(entry) => {
								const status = statusQuery.data?.find(
									(s) => s.provider === entry.provider,
								);
								return (
									<Link
										key={entry.id}
										to="/integracoes/$integrationId"
										params={{ integrationId: entry.id }}
									>
										<Card className="h-full transition-colors hover:border-primary/50">
											<CardHeader>
												<div className="flex items-center justify-between">
													<CardTitle className="text-base">
														{entry.title}
													</CardTitle>
													{status?.active && <Badge>Ativo</Badge>}
												</div>
												<CardDescription>{entry.description}</CardDescription>
											</CardHeader>
											<CardContent>
												<p className="text-xs text-muted-foreground">
													{entry.risk}
												</p>
											</CardContent>
										</Card>
									</Link>
								);
							},
						)}
					</div>
				</div>
			))}
		</PageContainer>
	);
}
