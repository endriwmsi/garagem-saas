export type IntegrationCatalogEntry = {
	id: "meta-cloud" | "evolution";
	provider: "meta_cloud" | "evolution";
	category: "Mensageria";
	title: string;
	description: string;
	// Risco/trade-off explícito — pedido do usuário: a UI precisa deixar
	// claro o que cada opção custa antes do contratante escolher.
	risk: string;
};

export const INTEGRATIONS_CATALOG: IntegrationCatalogEntry[] = [
	{
		id: "meta-cloud",
		provider: "meta_cloud",
		category: "Mensageria",
		title: "WhatsApp — Meta Cloud API",
		description:
			"API oficial da Meta. Mensagens fora da janela de 24h exigem template pré-aprovado.",
		risk: "Custo por conversa cobrado pela Meta. Exige aprovação de template antes de usar — mais lento pra configurar, mas sem risco de banimento do número.",
	},
	{
		id: "evolution",
		provider: "evolution",
		category: "Mensageria",
		title: "WhatsApp — Evolution API",
		description:
			"Integração não-oficial (self-hosted), sem exigência de template — mais comum entre oficinas pequenas.",
		risk: "Risco de banimento do número pelo WhatsApp por uso não-oficial. Mais barato e rápido de configurar, sem aprovação prévia de mensagem.",
	},
];
