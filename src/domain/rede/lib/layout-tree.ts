import type { Edge, Node } from "@xyflow/react";
import type { NetworkNodeData } from "#/domain/rede/components/network-node-card";
import type { NetworkTreeNode } from "#/domain/rede/types/rede";

export const NODE_WIDTH = 260;
export const NODE_HEIGHT = 96;
const H_GAP = 32;
const V_GAP = 80;

// Layout tipo org-chart: raízes lado a lado no topo, filhos descem por
// nível. Largura de cada subárvore = soma da largura dos filhos visíveis
// (só desce em nó expandido) — nó colapsado ou folha ocupa só NODE_WIDTH.
// Cache evita recomputar a mesma subárvore duas vezes (getWidth + layout).
function subtreeWidth(
	node: NetworkTreeNode,
	expanded: Set<string>,
	cache: Map<string, number>,
): number {
	const cached = cache.get(node.id);
	if (cached !== undefined) return cached;

	const isExpanded = expanded.has(node.id);
	let width = NODE_WIDTH;
	if (isExpanded && node.children.length > 0) {
		const childrenWidth = node.children.reduce(
			(sum, child, i) =>
				sum + subtreeWidth(child, expanded, cache) + (i > 0 ? H_GAP : 0),
			0,
		);
		width = Math.max(NODE_WIDTH, childrenWidth);
	}

	cache.set(node.id, width);
	return width;
}

export function layoutTree(
	roots: NetworkTreeNode[],
	expanded: Set<string>,
): { nodes: Node<NetworkNodeData>[]; edges: Edge[] } {
	const widthCache = new Map<string, number>();
	const nodes: Node<NetworkNodeData>[] = [];
	const edges: Edge[] = [];

	function place(
		node: NetworkTreeNode,
		x: number,
		y: number,
		parentId: string | null,
	) {
		const width = subtreeWidth(node, expanded, widthCache);
		const isExpanded = expanded.has(node.id);
		const hasChildren = node.children.length > 0;

		nodes.push({
			id: node.id,
			type: "networkNode",
			position: { x: x + width / 2 - NODE_WIDTH / 2, y },
			data: { node, hasChildren, expanded: isExpanded },
			draggable: false,
		});

		if (parentId) {
			edges.push({
				id: `${parentId}->${node.id}`,
				source: parentId,
				target: node.id,
				type: "smoothstep",
				style: { stroke: "var(--border)", strokeWidth: 1.5 },
			});
		}

		if (isExpanded && hasChildren) {
			let cursorX = x;
			for (const child of node.children) {
				place(child, cursorX, y + NODE_HEIGHT + V_GAP, node.id);
				cursorX += subtreeWidth(child, expanded, widthCache) + H_GAP;
			}
		}
	}

	let cursorX = 0;
	for (const root of roots) {
		place(root, cursorX, 0, null);
		cursorX += subtreeWidth(root, expanded, widthCache) + H_GAP;
	}

	return { nodes, edges };
}
