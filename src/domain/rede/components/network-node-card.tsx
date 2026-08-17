import { IconChevronRight } from "@tabler/icons-react";
import { Handle, type NodeProps, Position } from "@xyflow/react";
import { NODE_WIDTH } from "#/domain/rede/lib/layout-tree";
import type { NetworkTreeNode } from "#/domain/rede/types/rede";
import { Badge } from "#/shared/components/ui/badge";
import { cn } from "#/shared/lib/utils";

export interface NetworkNodeData extends Record<string, unknown> {
	node: NetworkTreeNode;
	hasChildren: boolean;
	expanded: boolean;
}

export function NetworkNodeCard({ data }: NodeProps) {
	const { node, hasChildren, expanded } = data as unknown as NetworkNodeData;

	return (
		<div
			className={cn(
				"rounded-lg border bg-card px-3 py-2 shadow-sm select-none",
				hasChildren && "cursor-pointer hover:bg-muted/40",
			)}
			style={{ width: NODE_WIDTH }}
		>
			<Handle type="target" position={Position.Top} className="opacity-0" />

			<div className="flex items-start justify-between gap-2">
				<div className="min-w-0">
					<p className="truncate text-sm font-medium">{node.name}</p>
					<p className="truncate text-xs text-muted-foreground">{node.email}</p>
				</div>

				{hasChildren && (
					<IconChevronRight
						className={cn(
							"size-4 shrink-0 text-muted-foreground transition-transform",
							expanded && "rotate-90",
						)}
					/>
				)}
			</div>

			<div className="mt-2 flex flex-wrap items-center gap-1">
				<Badge variant="outline" className="font-mono text-[10px]">
					{node.referralCode}
				</Badge>
				{node.accountType === "seat" && <Badge variant="secondary">Seat</Badge>}
				{node.banned && <Badge variant="destructive">Banido</Badge>}
				{!node.approved && node.accountType === "member" && (
					<Badge variant="outline">Pendente</Badge>
				)}
			</div>

			{hasChildren && (
				<span className="mt-1 block text-[10px] text-muted-foreground">
					{node.children.length} indicado(s) direto(s)
				</span>
			)}

			<Handle type="source" position={Position.Bottom} className="opacity-0" />
		</div>
	);
}
