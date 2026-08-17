import { IconTrash } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import { cn } from "#/shared/lib/utils";
import type { useAnnouncements } from "../hooks/use-dashboard";
import type { announcementTypeConfig } from "../lib/announcement-types";

export type AnnouncementRow = NonNullable<
	ReturnType<typeof useAnnouncements>["data"]
>[number];

export type AnnouncementItemComponentProps = {
	announcement: AnnouncementRow;
	canManage: boolean;
	onEdit: () => void;
	onDeleteRequest: () => void;
};

type AnnouncementItemProps = AnnouncementItemComponentProps & {
	config: (typeof announcementTypeConfig)[keyof typeof announcementTypeConfig];
	children?: ReactNode;
};

export function AnnouncementItem({
	announcement,
	config,
	canManage,
	onEdit,
	onDeleteRequest,
	children,
}: AnnouncementItemProps) {
	const TypeIcon = config.icon;

	return (
		<div className="rounded-lg border border-border/60 bg-muted/30">
			<div className="flex items-stretch justify-between gap-2">
				<button
					type="button"
					disabled={!canManage}
					onClick={onEdit}
					className={cn(
						"flex min-w-0 flex-1 items-center gap-3 rounded-lg p-3 text-left",
						canManage && "cursor-pointer transition-colors hover:bg-muted/60",
					)}
				>
					<div
						className={cn(
							"flex size-10 shrink-0 items-center justify-center rounded-lg",
							config.iconWrapClassName,
						)}
					>
						<TypeIcon className={cn("size-5", config.iconClassName)} />
					</div>
					<div className="min-w-0 space-y-1 pt-0.5">
						<div className="flex flex-wrap items-center gap-2">
							<span className="text-sm font-medium">{announcement.title}</span>
							{announcement.premiumOnly && (
								<Badge className="bg-chart-1 text-white">Premium</Badge>
							)}
							{canManage && !announcement.active && (
								<Badge variant="secondary">Inativo</Badge>
							)}
						</div>
						{announcement.description && (
							<p className="text-xs text-muted-foreground">
								{announcement.description}
							</p>
						)}
					</div>
				</button>
				{canManage && (
					<div className="flex items-start p-3 pl-0">
						<Button
							variant="ghost"
							size="icon"
							className="size-7 shrink-0 text-muted-foreground hover:text-destructive"
							onClick={onDeleteRequest}
						>
							<IconTrash className="h-4 w-4" />
							<span className="sr-only">Excluir aviso</span>
						</Button>
					</div>
				)}
			</div>
			{children && <div className="px-3 pb-3 pl-13">{children}</div>}
		</div>
	);
}
