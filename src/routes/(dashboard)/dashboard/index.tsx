import { createFileRoute } from "@tanstack/react-router";
import {
	MemberDashboard,
	type MemberMetrics,
} from "#/domain/dashboard/components/member-dashboard";
import {
	SeatDashboard,
	type SeatMetrics,
} from "#/domain/dashboard/components/seat-dashboard";
import { useDashboardMetrics } from "#/domain/dashboard/hooks/use-dashboard";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";

export const Route = createFileRoute("/(dashboard)/dashboard/")({
	head: () => ({
		meta: [
			{ title: "Dashboard — Abyo" },
			{
				name: "description",
				content: "Visão geral da sua conta na plataforma.",
			},
		],
	}),
	component: DashboardPage,
});

type RawMetrics = NonNullable<ReturnType<typeof useDashboardMetrics>["data"]>;

function isSeatMetrics(data: RawMetrics): data is RawMetrics & SeatMetrics {
	return data.role === "seat";
}

function isMemberMetrics(data: RawMetrics): data is RawMetrics & MemberMetrics {
	return data.role === "member";
}

function DashboardPage() {
	const { user } = Route.useRouteContext();
	const metricsQuery = useDashboardMetrics();
	const metrics = metricsQuery.data;

	return (
		<PageContainer>
			<PageHeader
				title={`Olá, ${user.name}`}
				description="Bem-vindo à plataforma."
			/>

			{metrics && isSeatMetrics(metrics) && <SeatDashboard metrics={metrics} />}
			{metrics && isMemberMetrics(metrics) && (
				<MemberDashboard metrics={metrics} referralCode={user.referralCode} />
			)}
		</PageContainer>
	);
}
