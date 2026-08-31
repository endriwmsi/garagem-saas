import {
	IconCalendarTime,
	IconCash,
	IconClipboardCheck,
	IconClipboardList,
	IconReceipt2,
} from "@tabler/icons-react";
import { createFileRoute } from "@tanstack/react-router";
import { AnnouncementsCard } from "#/domain/dashboard/components/announcements-card";
import { StatCard } from "#/domain/dashboard/components/stat-card";
import {
	useFaturamentoStats,
	useOrdensServicoStats,
} from "#/domain/ordens-servico/hooks/use-ordens-servico";
import { useMyPermissions } from "#/domain/roles/hooks/use-roles";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { formatCentsToBRL } from "#/shared/lib/utils";

export const Route = createFileRoute("/(dashboard)/dashboard/")({
	head: () => ({
		meta: [
			{ title: "Dashboard — Garagem SaaS" },
			{
				name: "description",
				content: "Visão geral da oficina.",
			},
		],
	}),
	component: DashboardPage,
});

function DashboardPage() {
	const { user } = Route.useRouteContext();
	const permissionsQuery = useMyPermissions();
	const isOwner = permissionsQuery.data?.isOwner ?? false;
	const permissions = permissionsQuery.data?.permissions;
	const canManageConteudo =
		isOwner || permissions?.conteudo?.includes("manage");
	const canReadOrdensServico =
		isOwner || Boolean(permissions?.ordens_servico?.includes("read"));
	const canReadFinanceiro =
		isOwner || Boolean(permissions?.financeiro?.includes("read"));

	const statsQuery = useOrdensServicoStats({
		enabled: permissionsQuery.isSuccess && canReadOrdensServico,
	});
	const faturamentoQuery = useFaturamentoStats({
		enabled: permissionsQuery.isSuccess && canReadFinanceiro,
	});

	const faturamentoChartData = faturamentoQuery.data?.serieMensal.map(
		(item) => ({ date: item.mes, value: item.valorCentavos }),
	);

	return (
		<PageContainer>
			<PageHeader
				title={`Olá, ${user.name}`}
				description="Bem-vindo à plataforma."
			/>

			{(canReadOrdensServico || canReadFinanceiro) && (
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
					{canReadOrdensServico && (
						<>
							<StatCard
								title="Ordens de serviço"
								value={statsQuery.data?.total ?? "—"}
								icon={IconClipboardList}
								subtext="Total cadastradas"
							/>
							<StatCard
								title="Em andamento"
								value={statsQuery.data?.emAndamento ?? "—"}
								icon={IconCalendarTime}
								subtext={
									statsQuery.data
										? `${statsQuery.data.atrasadas} atrasada(s)`
										: undefined
								}
							/>
							<StatCard
								title="Entregues"
								value={statsQuery.data?.entregues ?? "—"}
								icon={IconClipboardCheck}
								subtext="No estágio final do funil"
							/>
						</>
					)}
					{canReadFinanceiro && (
						<StatCard
							title="Faturamento do mês"
							value={formatCentsToBRL(
								faturamentoQuery.data?.faturamentoMesCentavos ?? 0,
							)}
							icon={IconCash}
							chartData={faturamentoChartData}
							chartValueLabel="Faturamento"
							chartValueFormatter={formatCentsToBRL}
						/>
					)}
				</div>
			)}

			{canReadFinanceiro && (
				<StatCard
					title="Faturamento total"
					value={formatCentsToBRL(
						faturamentoQuery.data?.faturamentoTotalCentavos ?? 0,
					)}
					icon={IconReceipt2}
					orientation="horizontal"
					className="w-full"
				/>
			)}

			<AnnouncementsCard
				className="min-h-72"
				canManage={Boolean(canManageConteudo)}
			/>
		</PageContainer>
	);
}
