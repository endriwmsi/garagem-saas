import { IconFileText, IconLayoutGrid, IconSearch } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { useActiveServices } from "#/domain/servicos/hooks/use-services";
import { getServiceIcon } from "#/domain/servicos/lib/service-icons";
import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";

const MAX_SERVICES = 6;

const CATEGORY_ICON = {
	servicos: IconFileText,
	consultas: IconSearch,
} as const;

export function ServicesShortcutCard({ className }: { className?: string }) {
	const servicesQuery = useActiveServices();
	const services = (servicesQuery.data ?? []).slice(0, MAX_SERVICES);

	return (
		<Card className={className}>
			<CardHeader>
				<CardTitle className="flex items-center gap-2 text-sm font-medium">
					<IconLayoutGrid className="h-4 w-4 text-chart-2" />
					Serviços
				</CardTitle>
			</CardHeader>
			<CardContent>
				{services.length === 0 ? (
					<div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed py-10 text-center">
						<div className="flex size-12 items-center justify-center rounded-full bg-muted">
							<IconLayoutGrid className="size-6 text-muted-foreground" />
						</div>
						<div className="space-y-1">
							<p className="font-medium text-sm">Nenhum serviço disponível</p>
							<p className="text-muted-foreground text-xs">
								Os serviços do catálogo vão aparecer aqui.
							</p>
						</div>
					</div>
				) : (
					<div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
						{services.map((service) => {
							const Icon = service.icon
								? getServiceIcon(service.icon)
								: (CATEGORY_ICON[service.category] ?? IconFileText);
							return (
								<Link
									key={service.id}
									to="/solicitacoes/nova"
									search={{ serviceId: service.id }}
									className="min-h-22 flex flex-col justify-center gap-2 rounded-lg border p-3 text-sm transition-colors hover:border-primary hover:bg-primary/5"
								>
									<div className="flex flex-col gap-2 items-center justify-center">
										<Icon className="size-6 shrink-0 text-primary" />
										<span className="line-clamp-2 text-center text-xs">
											{service.title}
										</span>
									</div>
								</Link>
							);
						})}
					</div>
				)}
			</CardContent>
			<CardFooter>
				<Link
					className="underline transition-colors hover:text-primary"
					to="/solicitacoes/nova"
					search={{ serviceId: "" }}
				>
					Ver todos os serviços
				</Link>
			</CardFooter>
		</Card>
	);
}
