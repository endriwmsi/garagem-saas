import { IconTrendingDown, IconTrendingUp } from "@tabler/icons-react";
import { Area, AreaChart, YAxis } from "recharts";
import { Badge } from "#/shared/components/ui/badge";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";
import {
	type ChartConfig,
	ChartContainer,
	ChartTooltip,
	ChartTooltipContent,
} from "#/shared/components/ui/chart";
import { cn } from "#/shared/lib/utils";

interface StatCardProps {
	title: string;
	value: string | number;
	subtext?: React.ReactNode;
	icon?: React.ElementType;
	chartData?: { date: string; value: number }[];
	/** rótulo da linha no tooltip do gráfico (padrão: "Valor"). */
	chartValueLabel?: string;
	/** formata o valor numérico exibido no tooltip do gráfico (padrão: toLocaleString). */
	chartValueFormatter?: (value: number) => string;
	trend?: {
		value: number;
		label?: string;
	};
	className?: string;
	orientation?: "vertical" | "horizontal";
	/** versão vertical compacta — header/valor menores, menos padding. */
	compact?: boolean;
}

// recharts precisa de uma cor de verdade nos atributos SVG (stopColor/stroke)
// — classe Tailwind não serve aí, só no resto do card (gradiente, ícone).
const CHART_COLOR = "var(--primary)";

export function StatCard({
	title,
	value,
	subtext,
	icon: Icon,
	chartData,
	chartValueLabel = "Valor",
	chartValueFormatter,
	trend,
	className,
	orientation = "vertical",
	compact = false,
}: StatCardProps) {
	const gradientId = `fill-stat-${title.replace(/\s+/g, "")}`;
	const isPositive = trend !== undefined && trend.value >= 0;
	const chartConfig: ChartConfig = {
		value: {
			label: chartValueLabel,
			color: "var(--primary)",
		},
	};

	if (orientation === "horizontal") {
		return (
			<Card
				className={cn(
					"shrink-0 snap-start overflow-hidden lg:max-w-none lg:flex-1",
					className,
				)}
			>
				<CardContent className="flex items-center gap-3 p-4">
					{Icon && (
						<div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/16">
							<Icon className="h-4 w-4 text-primary" />
						</div>
					)}
					<div className="min-w-0 flex-1">
						<p className="truncate text-xs text-muted-foreground">{title}</p>
						<div className="flex items-baseline gap-1.5">
							<span className="truncate text-lg font-bold">{value}</span>
							{trend && (
								<Badge
									className={cn(
										"inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-medium",
										isPositive
											? "bg-primary/10 text-primary"
											: "bg-destructive/10 text-destructive",
									)}
								>
									{isPositive ? (
										<IconTrendingUp className="h-2.5 w-2.5" />
									) : (
										<IconTrendingDown className="h-2.5 w-2.5" />
									)}
									{Math.abs(trend.value).toFixed(1)}%
								</Badge>
							)}
						</div>
						{subtext && (
							<p className="truncate text-[11px] text-muted-foreground">
								{subtext}
							</p>
						)}
					</div>
				</CardContent>
			</Card>
		);
	}

	if (compact) {
		return (
			<Card
				className={cn(
					"min-w-[70vw] snap-center justify-center overflow-hidden bg-linear-to-br from-primary/15 to-card py-3 sm:min-w-[38vw] lg:min-w-0",
					className,
				)}
			>
				<CardContent className="flex flex-col gap-3 px-3">
					<span className="truncate text-[10px] leading-none text-muted-foreground">
						{title}
					</span>
					<div className="flex flex-col gap-1">
						<span className="truncate text-base font-bold leading-none">
							{value}
						</span>
						{subtext && (
							<span className="truncate text-[10px] leading-none text-muted-foreground">
								{subtext}
							</span>
						)}
					</div>
				</CardContent>
			</Card>
		);
	}

	return (
		<Card
			className={cn(
				"min-w-[85vw] snap-center overflow-hidden bg-linear-to-br from-primary/12 to-card pb-0 sm:min-w-[45vw] lg:min-w-0 flex-1",
				className,
			)}
		>
			<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
				<CardTitle className="text-sm font-medium text-muted-foreground">
					{title}
				</CardTitle>
				{Icon && (
					<div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/16">
						<Icon className="h-4 w-4 text-primary" />
					</div>
				)}
			</CardHeader>
			<CardContent className="flex flex-1 flex-col p-0">
				<div className={chartData ? "px-6 pb-0" : "px-6 pb-4"}>
					<div className="flex items-baseline gap-2">
						<span className="text-3xl font-bold">{value}</span>
						{trend && (
							<span
								className={cn(
									"inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-medium",
									isPositive
										? "bg-primary/10 text-primary"
										: "bg-destructive/10 text-destructive",
								)}
							>
								{isPositive ? (
									<IconTrendingUp className="h-3 w-3" />
								) : (
									<IconTrendingDown className="h-3 w-3" />
								)}
								{Math.abs(trend.value).toFixed(1)}%
							</span>
						)}
					</div>
					{subtext && (
						<div className="h-4 text-xs text-muted-foreground">{subtext}</div>
					)}
					{trend?.label && !subtext && (
						<div className="h-4 text-xs text-muted-foreground">
							{trend.label}
						</div>
					)}
				</div>
				{chartData && chartData.length > 0 && (
					<div className="min-h-10 w-full flex-1 overflow-hidden">
						<ChartContainer
							config={chartConfig}
							className="aspect-auto h-full w-full"
						>
							<AreaChart
								data={chartData}
								margin={{ top: 5, right: 0, left: 0, bottom: 0 }}
							>
								<YAxis
									hide
									domain={[
										(dataMin: number) =>
											dataMin - (dataMin === 0 ? 1 : Math.abs(dataMin) * 0.15),
										(dataMax: number) => dataMax + Math.abs(dataMax) * 0.1,
									]}
								/>
								<defs>
									<linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
										<stop
											offset="5%"
											stopColor={CHART_COLOR}
											stopOpacity={0.8}
										/>
										<stop
											offset="95%"
											stopColor={CHART_COLOR}
											stopOpacity={0.1}
										/>
									</linearGradient>
								</defs>
								<Area
									dataKey="value"
									type="natural"
									fill={`url(#${gradientId})`}
									fillOpacity={1}
									stroke={CHART_COLOR}
									strokeWidth={2}
									isAnimationActive={false}
								/>
								<ChartTooltip
									cursor={false}
									content={
										<ChartTooltipContent
											label={title}
											hideLabel
											indicator="line"
											valueFormatter={chartValueFormatter}
										/>
									}
								/>
							</AreaChart>
						</ChartContainer>
					</div>
				)}
			</CardContent>
		</Card>
	);
}
