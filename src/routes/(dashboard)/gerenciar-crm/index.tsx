import { createFileRoute } from "@tanstack/react-router";
import { Settings } from "lucide-react";
import { hasPermission } from "#/core/auth/permissions";
import { EstagiosManager } from "#/domain/crm/components/estagios-manager";
import { KanbanBoard } from "#/domain/crm/components/kanban-board";
import {
	useEstagios,
	useOrdensServico,
} from "#/domain/ordens-servico/hooks/use-ordens-servico";
import { useMyPermissions } from "#/domain/roles/hooks/use-roles";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Button } from "#/shared/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "#/shared/components/ui/dialog";

export const Route = createFileRoute("/(dashboard)/gerenciar-crm/")({
	head: () => ({
		meta: [
			{ title: "CRM — Garagem SaaS" },
			{
				name: "description",
				content: "Funil de ordens de serviço — arraste entre estágios.",
			},
		],
	}),
	component: CrmPage,
});

function CrmPage() {
	const estagiosQuery = useEstagios();
	const ordensServicoQuery = useOrdensServico({ search: "" });
	const permissionsQuery = useMyPermissions();

	const canManageEstagios = Boolean(
		permissionsQuery.data?.isOwner ||
			hasPermission(permissionsQuery.data?.permissions, "crm:manage"),
	);

	return (
		<PageContainer className="flex h-full flex-col">
			<PageHeader
				title="CRM"
				description="Funil de ordens de serviço — arraste entre estágios."
				actions={
					canManageEstagios && (
						<Dialog>
							<DialogTrigger asChild>
								<Button variant="outline" className="gap-1">
									<Settings className="size-4" />
									Estágios
								</Button>
							</DialogTrigger>
							<DialogContent className="max-w-lg">
								<DialogHeader>
									<DialogTitle>Estágios do funil</DialogTitle>
								</DialogHeader>
								<EstagiosManager estagios={estagiosQuery.data ?? []} />
							</DialogContent>
						</Dialog>
					)
				}
			/>

			<div className="min-h-0 flex-1">
				<KanbanBoard
					estagios={estagiosQuery.data ?? []}
					ordensServico={ordensServicoQuery.data ?? []}
				/>
			</div>
		</PageContainer>
	);
}
