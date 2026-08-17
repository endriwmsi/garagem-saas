import {
	ORGAO_STATUS_DOT_CLASSES,
	ORGAO_STATUS_LABEL,
	ORGAO_STATUS_ORDER,
} from "#/domain/acoes/lib/acao-badges";
import { cn } from "#/shared/lib/utils";

export function OrgaoStatusLegend({ className }: { className?: string }) {
	return (
		<div
			className={cn(
				"flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground",
				className,
			)}
		>
			{ORGAO_STATUS_ORDER.map((status) => (
				<span key={status} className="flex items-center gap-1.5">
					<span
						className={cn(
							"size-2 rounded-full",
							ORGAO_STATUS_DOT_CLASSES[status],
						)}
					/>
					{ORGAO_STATUS_LABEL[status]}
				</span>
			))}
		</div>
	);
}
