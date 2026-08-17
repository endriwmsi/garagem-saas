import {
	Background,
	Controls,
	type Node,
	type NodeMouseHandler,
	type NodeTypes,
	ReactFlow,
	ReactFlowProvider,
	useReactFlow,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { NetworkNodeData } from "#/domain/rede/components/network-node-card";
import { NetworkNodeCard } from "#/domain/rede/components/network-node-card";
import { layoutTree } from "#/domain/rede/lib/layout-tree";
import type { NetworkTreeNode } from "#/domain/rede/types/rede";

const nodeTypes: NodeTypes = { networkNode: NetworkNodeCard };

interface NetworkTreeProps {
	nodes: NetworkTreeNode[];
	emptyMessage?: string;
}

interface NetworkCanvasProps {
	nodes: NetworkTreeNode[];
	expanded: Set<string>;
	onToggle: (id: string) => void;
}

function NetworkCanvas({ nodes, expanded, onToggle }: NetworkCanvasProps) {
	const { fitView } = useReactFlow();
	const { nodes: flowNodes, edges: flowEdges } = useMemo(
		() => layoutTree(nodes, expanded),
		[nodes, expanded],
	);

	// `fitView` (prop) só roda no mount. Sem isto, expandir um nó mais fundo
	// revela cards fora da área que o fitView inicial enquadrou — dá a
	// impressão de que o clique não fez nada.
	// biome-ignore lint/correctness/useExhaustiveDependencies: flowNodes só dispara o refit, não é lido no corpo
	useEffect(() => {
		const frame = requestAnimationFrame(() => {
			fitView({ padding: 0.2, duration: 200 });
		});
		return () => cancelAnimationFrame(frame);
	}, [flowNodes, fitView]);

	// Clique no node é tratado pela API oficial do XYFlow (`onNodeClick`) em
	// vez de handler dentro do node custom — dentro do node, o pointerdown
	// disputa com o pipeline de drag/pan do próprio XYFlow e o clique nunca
	// chegava a disparar.
	const handleNodeClick = useCallback<NodeMouseHandler<Node<NetworkNodeData>>>(
		(_event, node) => {
			if (node.data.hasChildren) {
				onToggle(node.data.node.id);
			}
		},
		[onToggle],
	);

	return (
		<ReactFlow
			nodes={flowNodes}
			edges={flowEdges}
			nodeTypes={nodeTypes}
			nodesDraggable={false}
			nodesConnectable={false}
			onNodeClick={handleNodeClick}
			panOnDrag
			zoomOnScroll
			zoomOnPinch
			minZoom={0.2}
			maxZoom={1.5}
			fitView
			fitViewOptions={{ padding: 0.2 }}
		>
			<Background gap={16} size={1} />
			<Controls showInteractive={false} />
		</ReactFlow>
	);
}

export function NetworkTree({
	nodes,
	emptyMessage = "Nenhum indicado encontrado.",
}: NetworkTreeProps) {
	const [expanded, setExpanded] = useState<Set<string>>(new Set());
	const initialized = useRef(false);

	// Estado inicial só roda uma vez, quando os dados chegam — refetch depois
	// não deve resetar expand/collapse que o usuário já ajustou manualmente.
	useEffect(() => {
		if (!initialized.current && nodes.length > 0) {
			setExpanded(new Set(nodes.map((node) => node.id)));
			initialized.current = true;
		}
	}, [nodes]);

	const toggleNode = useCallback((id: string) => {
		setExpanded((prev) => {
			const next = new Set(prev);
			if (next.has(id)) {
				next.delete(id);
			} else {
				next.add(id);
			}
			return next;
		});
	}, []);

	if (nodes.length === 0) {
		return <p className="text-sm text-muted-foreground">{emptyMessage}</p>;
	}

	return (
		<div className="h-150 w-full overflow-hidden rounded-md border">
			<ReactFlowProvider>
				<NetworkCanvas
					nodes={nodes}
					expanded={expanded}
					onToggle={toggleNode}
				/>
			</ReactFlowProvider>
		</div>
	);
}
