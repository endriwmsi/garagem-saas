import { createServerFn } from "@tanstack/react-start";
import {
	and,
	count,
	eq,
	gte,
	isNotNull,
	isNull,
	lt,
	sql,
	sum,
} from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

function startOfMonth(): Date {
	const now = new Date();
	return new Date(now.getFullYear(), now.getMonth(), 1);
}

function startOfLastMonth(): Date {
	const now = new Date();
	return new Date(now.getFullYear(), now.getMonth() - 1, 1);
}

async function getDailyRevenueChartData() {
	const fourteenDaysAgo = new Date();
	fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 13);
	fourteenDaysAgo.setHours(0, 0, 0, 0);

	const rows = await db
		.select({
			date: sql<string>`to_char(${schema.serviceRequest.paidAt}, 'YYYY-MM-DD')`,
			value: sum(schema.serviceRequest.totalPriceInCents),
		})
		.from(schema.serviceRequest)
		.where(
			and(
				eq(schema.serviceRequest.paid, true),
				gte(schema.serviceRequest.paidAt, fourteenDaysAgo),
			),
		)
		.groupBy(sql`to_char(${schema.serviceRequest.paidAt}, 'YYYY-MM-DD')`)
		.orderBy(sql`to_char(${schema.serviceRequest.paidAt}, 'YYYY-MM-DD')`);

	return rows.map((row) => ({
		date: row.date,
		// chartData é exibido em reais (não centavos) — o tooltip padrão do
		// recharts só faz toLocaleString() no valor bruto, sem saber que é dinheiro.
		value: Number(row.value ?? 0) / 100,
	}));
}

async function getDailyEnviosChartData(userId: string) {
	const fourteenDaysAgo = new Date();
	fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 13);
	fourteenDaysAgo.setHours(0, 0, 0, 0);

	const rows = await db
		.select({
			date: sql<string>`to_char(${schema.serviceRequest.createdAt}, 'YYYY-MM-DD')`,
			value: count(),
		})
		.from(schema.serviceRequest)
		.where(
			and(
				eq(schema.serviceRequest.userId, userId),
				gte(schema.serviceRequest.createdAt, fourteenDaysAgo),
			),
		)
		.groupBy(sql`to_char(${schema.serviceRequest.createdAt}, 'YYYY-MM-DD')`)
		.orderBy(sql`to_char(${schema.serviceRequest.createdAt}, 'YYYY-MM-DD')`);

	return rows.map((row) => ({ date: row.date, value: Number(row.value ?? 0) }));
}

async function getSeatMetrics() {
	const monthStart = startOfMonth();
	const lastMonthStart = startOfLastMonth();

	const [{ value: totalMembers }] = await db
		.select({ value: count() })
		.from(schema.user)
		.where(eq(schema.user.accountType, "member"));

	const [{ value: pendingApprovals }] = await db
		.select({ value: count() })
		.from(schema.user)
		.where(
			and(
				eq(schema.user.accountType, "member"),
				eq(schema.user.approved, false),
				eq(schema.user.banned, false),
			),
		);

	const [{ value: enviosThisMonth }] = await db
		.select({ value: count() })
		.from(schema.serviceRequest)
		.where(gte(schema.serviceRequest.createdAt, monthStart));

	const [{ value: totalRevenue }] = await db
		.select({ value: sum(schema.serviceRequest.totalPriceInCents) })
		.from(schema.serviceRequest)
		.where(eq(schema.serviceRequest.paid, true));

	const [{ value: revenueThisMonth }] = await db
		.select({ value: sum(schema.serviceRequest.totalPriceInCents) })
		.from(schema.serviceRequest)
		.where(
			and(
				eq(schema.serviceRequest.paid, true),
				gte(schema.serviceRequest.paidAt, monthStart),
			),
		);

	const [{ value: revenueLastMonth }] = await db
		.select({ value: sum(schema.serviceRequest.totalPriceInCents) })
		.from(schema.serviceRequest)
		.where(
			and(
				eq(schema.serviceRequest.paid, true),
				gte(schema.serviceRequest.paidAt, lastMonthStart),
				lt(schema.serviceRequest.paidAt, monthStart),
			),
		);

	// Cobrança de mensalidade = pix_charge confirmada sem nenhuma
	// service_request apontando pra ela (ver getMemberSubscriptionPayments).
	const [{ value: subscriptionRevenue }] = await db
		.select({ value: sum(schema.pixCharge.totalAmountInCents) })
		.from(schema.pixCharge)
		.leftJoin(
			schema.serviceRequest,
			eq(schema.serviceRequest.pixChargeId, schema.pixCharge.id),
		)
		.where(
			and(
				eq(schema.pixCharge.status, "confirmed"),
				isNull(schema.serviceRequest.id),
			),
		);

	const [{ value: subscriptionRevenueThisMonth }] = await db
		.select({ value: sum(schema.pixCharge.totalAmountInCents) })
		.from(schema.pixCharge)
		.leftJoin(
			schema.serviceRequest,
			eq(schema.serviceRequest.pixChargeId, schema.pixCharge.id),
		)
		.where(
			and(
				eq(schema.pixCharge.status, "confirmed"),
				isNull(schema.serviceRequest.id),
				gte(schema.pixCharge.confirmedAt, monthStart),
			),
		);

	const [{ value: subscriptionRevenueLastMonth }] = await db
		.select({ value: sum(schema.pixCharge.totalAmountInCents) })
		.from(schema.pixCharge)
		.leftJoin(
			schema.serviceRequest,
			eq(schema.serviceRequest.pixChargeId, schema.pixCharge.id),
		)
		.where(
			and(
				eq(schema.pixCharge.status, "confirmed"),
				isNull(schema.serviceRequest.id),
				gte(schema.pixCharge.confirmedAt, lastMonthStart),
				lt(schema.pixCharge.confirmedAt, monthStart),
			),
		);

	const [{ value: pendingWithdrawals }] = await db
		.select({ value: count() })
		.from(schema.withdrawal)
		.where(eq(schema.withdrawal.status, "pending"));

	const [{ value: totalIndicacoes }] = await db
		.select({ value: count() })
		.from(schema.user)
		.where(isNotNull(schema.user.referredBy));

	const [{ value: commissionsGenerated }] = await db
		.select({ value: sum(schema.commission.amountInCents) })
		.from(schema.commission);

	const [{ value: commissionsPaid }] = await db
		.select({ value: sum(schema.commission.amountInCents) })
		.from(schema.commission)
		.where(eq(schema.commission.status, "paid"));

	const [{ value: bannedUsers }] = await db
		.select({ value: count() })
		.from(schema.user)
		.where(eq(schema.user.banned, true));

	const [{ value: activeSubscribers }] = await db
		.select({ value: count() })
		.from(schema.subscription)
		.innerJoin(schema.plan, eq(schema.plan.id, schema.subscription.planId))
		.where(
			and(
				eq(schema.subscription.status, "active"),
				eq(schema.plan.isDefault, false),
			),
		);

	const revenueChartData = await getDailyRevenueChartData();

	return {
		role: "seat" as const,
		totalMembers,
		pendingApprovals,
		enviosThisMonth,
		totalRevenueInCents:
			Number(totalRevenue ?? 0) + Number(subscriptionRevenue ?? 0),
		revenueThisMonthInCents:
			Number(revenueThisMonth ?? 0) + Number(subscriptionRevenueThisMonth ?? 0),
		revenueLastMonthInCents:
			Number(revenueLastMonth ?? 0) + Number(subscriptionRevenueLastMonth ?? 0),
		pendingWithdrawals,
		totalIndicacoes,
		commissionsGeneratedInCents: Number(commissionsGenerated ?? 0),
		commissionsPaidInCents: Number(commissionsPaid ?? 0),
		bannedUsers,
		activeSubscribers,
		revenueChartData,
	};
}

async function getMemberMetrics(userId: string, referralCode: string) {
	const [{ value: myEnvios }] = await db
		.select({ value: count() })
		.from(schema.serviceRequest)
		.where(eq(schema.serviceRequest.userId, userId));

	const [{ value: directReferrals }] = await db
		.select({ value: count() })
		.from(schema.user)
		.where(eq(schema.user.referredBy, referralCode));

	const [balance] = await db
		.select()
		.from(schema.userBalance)
		.where(eq(schema.userBalance.userId, userId))
		.limit(1);

	const enviosChartData = await getDailyEnviosChartData(userId);

	return {
		role: "member" as const,
		myEnvios,
		directReferrals,
		availableBalanceInCents: balance?.availableBalanceInCents ?? 0,
		pendingBalanceInCents: balance?.pendingBalanceInCents ?? 0,
		enviosChartData,
	};
}

export const getMetrics = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.handler(async ({ context }) => {
		if (context.user.accountType === "seat") {
			return getSeatMetrics();
		}
		return getMemberMetrics(context.user.id, context.user.referralCode);
	});
