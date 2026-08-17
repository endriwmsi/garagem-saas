// Catálogo de integrações — metadado de apresentação fixo (título,
// descrição, categoria, imagem opcional), versionado junto do código, não
// editável pelo contratante. Cresce só adicionando entradas aqui, sem
// redesenhar a tela `/integracoes`. `kind` diz que tipo de config resolve o
// status/badge do card — hoje só "payment_gateway" (cruza com
// `list-gateway-configs`); um tipo de integração futuro sem config própria
// ainda pode entrar aqui sem badge de status nenhum.
export interface IntegrationDefinition {
	id: string;
	category: string;
	title: string;
	description: string;
	imageUrl?: string;
	kind: "payment_gateway";
}

export const INTEGRATIONS_CATALOG: IntegrationDefinition[] = [
	{
		id: "woovi",
		category: "Pagamentos",
		title: "Woovi",
		description:
			"Recebimento de PIX via Woovi/OpenPix — cobrança avulsa de solicitações e assinaturas.",
		kind: "payment_gateway",
	},
	{
		id: "asaas",
		category: "Pagamentos",
		title: "Asaas",
		description:
			"Recebimento de PIX via Asaas — cobrança avulsa de solicitações e assinaturas.",
		kind: "payment_gateway",
	},
];

export function getIntegrationDefinition(
	id: string,
): IntegrationDefinition | undefined {
	return INTEGRATIONS_CATALOG.find((integration) => integration.id === id);
}
