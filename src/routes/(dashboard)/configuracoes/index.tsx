import { createFileRoute } from "@tanstack/react-router";
import { InstallationSettings } from "#/domain/dashboard/components/settings/installation-settings";
import { ProfileOverview } from "#/domain/dashboard/components/settings/profile-overview";
import { configuracoesSearchSchema } from "#/domain/dashboard/schemas/configuracoes";
import { useMyPermissions } from "#/domain/roles/hooks/use-roles";

export const Route = createFileRoute("/(dashboard)/configuracoes/")({
	validateSearch: configuracoesSearchSchema,
	head: () => ({
		meta: [
			{ title: "Configurações — Garagem SaaS" },
			{
				name: "description",
				content: "Perfil e preferências da sua conta.",
			},
		],
	}),
	component: ConfiguracoesPage,
});

function ConfiguracoesPage() {
	const { user } = Route.useRouteContext();
	const { tab } = Route.useSearch();
	const permissionsQuery = useMyPermissions();
	const canManageConfiguracoes =
		permissionsQuery.data?.isOwner ||
		permissionsQuery.data?.permissions?.configuracoes?.includes("manage");

	return (
		<ProfileOverview
			user={user}
			defaultTab={tab}
			installationContent={
				canManageConfiguracoes ? <InstallationSettings /> : undefined
			}
		/>
	);
}
