import { useMyPermissions } from "#/domain/roles/hooks/use-roles";
import { formatCentsToBRL } from "#/shared/components/ui/currency-input";
import { useLatestAcoes } from "../hooks/use-dashboard";
import { AdBannersCard } from "./ad-banners-card";
import { AnnouncementsCard } from "./announcements-card";
import { LatestAcoesCard } from "./latest-acoes-card";
import { StatCard } from "./stat-card";

export type SeatMetrics = {
	totalMembers: number;
	pendingApprovals: number;
	enviosThisMonth: number;
	totalRevenueInCents: number;
	revenueThisMonthInCents: number;
	revenueLastMonthInCents: number;
	pendingWithdrawals: number;
	totalIndicacoes: number;
	commissionsGeneratedInCents: number;
	commissionsPaidInCents: number;
	bannedUsers: number;
	activeSubscribers: number;
	revenueChartData: { date: string; value: number }[];
};

export function SeatDashboard({ metrics }: { metrics: SeatMetrics }) {
	const latestAcoesQuery = useLatestAcoes();
	const permissionsQuery = useMyPermissions();
	// `conteudo:manage` governa avisos e banners de anúncio.
	const canManageConteudo =
		permissionsQuery.data?.isOwner ||
		permissionsQuery.data?.permissions?.conteudo?.includes("manage");

	return (
		<div className="space-y-4">
			<div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
				<StatCard
					title="Faturamento Mensal"
					value={formatCentsToBRL(metrics.revenueThisMonthInCents)}
					subtext={`Mês passado: ${formatCentsToBRL(metrics.revenueLastMonthInCents)}`}
					chartData={metrics.revenueChartData}
					chartValueLabel="Faturamento"
					chartValueFormatter={(value) =>
						value.toLocaleString("pt-BR", {
							style: "currency",
							currency: "BRL",
						})
					}
					className="col-span-2 h-43.75 min-w-0 sm:col-span-1 sm:row-span-2 sm:min-w-0"
				/>
				<StatCard
					title="Faturamento Bruto"
					value={formatCentsToBRL(metrics.totalRevenueInCents)}
					subtext="Período total"
					compact
					className="min-w-0 sm:min-w-0"
				/>
				<StatCard
					title="Membros Cadastrados"
					value={metrics.totalMembers}
					subtext="Total de usuários"
					compact
					className="min-w-0 sm:min-w-0"
				/>
				<StatCard
					title="Aprovações pendentes"
					value={metrics.pendingApprovals}
					subtext="Aguardando revisão"
					compact
					className="min-w-0 sm:min-w-0"
				/>
				<StatCard
					title="Total de Indicações"
					value={metrics.totalIndicacoes}
					subtext="Usuários indicados"
					compact
					className="min-w-0 sm:min-w-0"
				/>
				<StatCard
					title="Comissões geradas"
					value={formatCentsToBRL(metrics.commissionsGeneratedInCents)}
					subtext="Em comissões geradas"
					compact
					className="min-w-0 sm:min-w-0"
				/>
				<StatCard
					title="Comissões Pagas"
					value={formatCentsToBRL(metrics.commissionsPaidInCents)}
					subtext="Sacadas por members"
					compact
					className="min-w-0 sm:min-w-0"
				/>
				<StatCard
					title="Usuários Banidos"
					value={metrics.bannedUsers}
					subtext="Contas banidas"
					compact
					className="min-w-0 sm:min-w-0"
				/>
				<StatCard
					title="Assinantes Ativos"
					value={metrics.activeSubscribers}
					subtext="Assinaturas em dia"
					compact
					className="min-w-0 sm:min-w-0"
				/>
			</div>

			<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
				<AnnouncementsCard
					className="min-h-72"
					canManage={Boolean(canManageConteudo)}
				/>
				{canManageConteudo && <AdBannersCard className="min-h-72" />}
				<LatestAcoesCard
					className="min-h-72"
					acoes={latestAcoesQuery.data ?? []}
				/>
			</div>
		</div>
	);
}
