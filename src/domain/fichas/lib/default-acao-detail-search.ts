// Search default pra links que levam a /gerenciar-acoes/$acaoId a partir de
// fora da tela (linha de tabela de ação, badge de ação em envios/fichas) —
// mesmos defaults do listAcaoFichasSearchSchema.
export const DEFAULT_ACAO_DETAIL_SEARCH = {
	search: "",
	status: "all",
	serviceId: "all",
	page: 1,
	pageSize: 20,
} as const;
