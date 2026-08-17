import { IconCrown, IconTrophy, IconUsers } from "@tabler/icons-react";
import { useState } from "react";
import {
	Avatar,
	AvatarFallback,
	AvatarImage,
} from "#/shared/components/ui/avatar";
import { Badge } from "#/shared/components/ui/badge";
import {
	Card,
	CardContent,
	CardFooter,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";
import {
	Popover,
	PopoverAnchor,
	PopoverContent,
} from "#/shared/components/ui/popover";
import { cn, formatShortName, getUserInitials } from "#/shared/lib/utils";

type PodiumEntry = {
	userId: string;
	name: string;
	image: string | null;
	clientCount: number;
};

const MAX_PODIUM_ENTRIES = 5;

const RANK_STYLE: Record<
	number,
	{
		avatarSize: "lg" | "default" | "sm";
		bar: string;
		badge: string;
		ring: string;
		medal: string;
	}
> = {
	0: {
		avatarSize: "default",
		bar: "h-16 bg-chart-1",
		badge: "bg-chart-1",
		ring: "ring-4 ring-chart-1",
		medal: "text-chart-1",
	},
	1: {
		avatarSize: "sm",
		bar: "h-12 bg-chart-3",
		badge: "bg-chart-3",
		ring: "ring-2 ring-chart-3",
		medal: "text-chart-3",
	},
	2: {
		avatarSize: "sm",
		bar: "h-9 bg-chart-4",
		badge: "bg-chart-4",
		ring: "ring-2 ring-chart-4",
		medal: "text-chart-4",
	},
	3: {
		avatarSize: "sm",
		bar: "h-7 bg-muted-foreground/50",
		badge: "bg-muted-foreground",
		ring: "ring-2 ring-border",
		medal: "text-muted-foreground",
	},
	4: {
		avatarSize: "sm",
		bar: "h-4 bg-muted-foreground/50",
		badge: "bg-muted-foreground",
		ring: "ring-2 ring-border",
		medal: "text-muted-foreground",
	},
};

type PodiumCardProps = {
	entries: PodiumEntry[];
	className?: string;
};

export function PodiumCard({ entries, className }: PodiumCardProps) {
	const ranked = entries
		.slice(0, MAX_PODIUM_ENTRIES)
		.map((entry, rank) => ({ entry, rank }));

	// Exibido do pior colocado (esquerda) pro 1º lugar (direita) — escadinha.
	const displayOrder = [...ranked].reverse();

	return (
		<Card className={cn("bg-linear-to-br from-primary/12 to-card", className)}>
			<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
				<CardTitle className="flex items-center gap-2 text-sm font-medium">
					<IconTrophy className="h-4 w-4 text-chart-1" />
					Top Parceiros
				</CardTitle>
			</CardHeader>
			<CardContent className="flex flex-1 flex-col items-center justify-end gap-1.5 p-3 pt-0 -mb-6">
				{ranked.length === 0 ? (
					<p className="text-sm text-muted-foreground">
						Ainda não há dados suficientes para o ranking.
					</p>
				) : (
					<div className="flex w-full items-end justify-center gap-1.5">
						{displayOrder.map(({ entry, rank }) => (
							<PodiumEntryColumn
								key={entry.userId}
								entry={entry}
								style={RANK_STYLE[rank] ?? RANK_STYLE[4]}
								isFirst={rank === 0}
							/>
						))}
					</div>
				)}
			</CardContent>
			<CardFooter>
				<p className="text-center text-xs text-muted-foreground">
					Parceiros que mais enviaram clientes.
				</p>
			</CardFooter>
		</Card>
	);
}

function PodiumEntryColumn({
	entry,
	style,
	isFirst,
}: {
	entry: PodiumEntry;
	style: (typeof RANK_STYLE)[number];
	isFirst: boolean;
}) {
	const [open, setOpen] = useState(false);

	return (
		<div className="flex min-w-0 flex-1 flex-col items-center gap-1">
			<div className="relative">
				<Avatar size={style.avatarSize} className={style.ring}>
					{entry.image && <AvatarImage src={entry.image} alt={entry.name} />}
					<AvatarFallback>{getUserInitials(entry.name)}</AvatarFallback>
				</Avatar>
				{isFirst && (
					<IconCrown
						className={`absolute -top-4 left-1/2 h-4 w-4 -translate-x-1/2 ${style.medal}`}
					/>
				)}
			</div>
			<span className="max-w-full truncate text-center text-xs font-medium">
				{formatShortName(entry.name)}
			</span>
			<Popover open={open}>
				<PopoverAnchor asChild>
					<Badge
						className={cn("text-center text-black text-xs", style.badge)}
						onMouseEnter={() => setOpen(true)}
						onMouseLeave={() => setOpen(false)}
					>
						<IconUsers className="h-3 w-3" />
						{entry.clientCount}
					</Badge>
				</PopoverAnchor>
				<PopoverContent
					className="w-auto px-3 py-1.5 text-sm"
					onOpenAutoFocus={(event) => event.preventDefault()}
				>
					{entry.clientCount} clientes
				</PopoverContent>
			</Popover>
			<div className={cn("w-8 rounded-t-lg", style.bar)} />
		</div>
	);
}
