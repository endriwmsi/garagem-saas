import {
	IconArrowRight,
	IconClockHour4,
	IconSend,
	IconUsersGroup,
	IconWallet,
} from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { ReferralLinkCard } from "#/domain/rede/components/referral-link-card";
import { useLatestEnvios } from "#/domain/solicitacoes/hooks/use-envios";
import { formatCentsToBRL } from "#/shared/components/ui/currency-input";
import { useActiveAdBanners } from "../hooks/use-ad-banners";
import { useLatestAcoes, usePodium } from "../hooks/use-dashboard";
import { AdBanner } from "./ad-banner";
import { AnnouncementsCard } from "./announcements-card";
import { LatestAcoesCard } from "./latest-acoes-card";
import { LatestSolicitacoesCard } from "./latest-solicitacoes-card";
import { PodiumCard } from "./podium-card";
import { ServicesShortcutCard } from "./services-shortcut-card";
import { StatCard } from "./stat-card";

export type MemberMetrics = {
	myEnvios: number;
	directReferrals: number;
	availableBalanceInCents: number;
	pendingBalanceInCents: number;
	enviosChartData: { date: string; value: number }[];
};

export function MemberDashboard({
	metrics,
	referralCode,
}: {
	metrics: MemberMetrics;
	referralCode: string;
}) {
	const podiumQuery = usePodium();
	const latestAcoesQuery = useLatestAcoes();
	const latestEnviosQuery = useLatestEnvios();
	const adBannersQuery = useActiveAdBanners();

	return (
		<div className="space-y-4">
			<AdBanner banners={adBannersQuery.data ?? []} className="h-40" />

			<div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
				<div className="col-span-1 flex flex-col gap-4 sm:col-span-4">
					<div className="scroll-fade-x no-scrollbar flex snap-x -ml-4 -mr-3.5 -mx-12 snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-4">
						<StatCard
							title="Saldo disponível"
							value={formatCentsToBRL(metrics.availableBalanceInCents)}
							subtext="Pronto para saque"
							icon={IconWallet}
						/>
						<StatCard
							title="Saldo em carência"
							value={formatCentsToBRL(metrics.pendingBalanceInCents)}
							subtext="Libera em até 7 dias"
							icon={IconClockHour4}
						/>
						<StatCard
							title="Meus envios"
							value={metrics.myEnvios}
							subtext="Total realizados"
							icon={IconSend}
						/>
						<StatCard
							title="Indicados diretos"
							value={metrics.directReferrals}
							subtext="Sua rede direta"
							icon={IconUsersGroup}
						/>
					</div>

					<div className="flex flex-col gap-4 sm:flex-row">
						<Link
							to="/solicitacoes/nova"
							search={{ serviceId: "" }}
							className="group flex w-full shrink-0 items-center justify-between gap-3 rounded-xl bg-linear-to-br from-emerald-700 to-primary p-5 text-primary-foreground transition-all duration-200 hover:shadow-lg hover:shadow-primary/20 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:w-64 dark:from-emerald-700 dark:to-primary"
						>
							<div className="space-y-1 text-white">
								<p className="font-bold text-lg uppercase tracking-wide sm:text-2xl">
									Nova Solicitação
								</p>
								<p className="text-sm text-white/90">
									Comece agora uma nova solicitação para seu cliente.
								</p>
							</div>
							<span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-primary transition-transform duration-200 group-hover:translate-x-0.5">
								<IconArrowRight className="size-6" />
							</span>
						</Link>
						<ReferralLinkCard referralCode={referralCode} className="flex-1" />
					</div>

					<div className="grid grid-cols-1 gap-4 sm:grid-cols-5">
						<LatestSolicitacoesCard
							className="col-span-4 sm:col-span-3"
							envios={latestEnviosQuery.data}
						/>
						<ServicesShortcutCard className="col-span-4 sm:col-span-2" />
					</div>
				</div>

				<div className="col-span-1 flex flex-col gap-4 sm:col-span-2">
					<PodiumCard entries={podiumQuery.data ?? []} />
					<AnnouncementsCard canManage={false} />
					<LatestAcoesCard acoes={latestAcoesQuery.data ?? []} />
				</div>
			</div>

			<div className="grid grid-cols-1 gap-4 lg:grid-cols-3" />
		</div>
	);
}
