import type { NetworkNode, NetworkTreeNode } from "../types/rede";

// `referredBy` guarda o `referralCode` de quem indicou (não é FK, ver
// `user.ts`) — monta a floresta ligando cada nó ao pai por código. Nó cujo
// `referredBy` não resolve dentro do conjunto recebido (indicador de fora do
// escopo, ou nenhum indicador) vira raiz.
export function buildForest(nodes: NetworkNode[]): NetworkTreeNode[] {
	const byCode = new Map<string, NetworkTreeNode>();
	for (const node of nodes) {
		byCode.set(node.referralCode, { ...node, children: [] });
	}

	const roots: NetworkTreeNode[] = [];
	for (const node of byCode.values()) {
		const parent = node.referredBy ? byCode.get(node.referredBy) : undefined;
		if (parent) {
			parent.children.push(node);
		} else {
			roots.push(node);
		}
	}
	return roots;
}
