export type OrgaoStatus =
	| "aguardando_baixas"
	| "baixas_iniciadas"
	| "baixas_completas";

export type CustomerStatus =
	| "aguardando"
	| "em_analise"
	| "aprovado"
	| "reprovado"
	| "baixas_iniciadas"
	| "baixas_completas"
	| "baixas_negadas"
	| "entrar_em_contato";

export type ConsultaOrgao = {
	field: string;
	label: string;
	status: OrgaoStatus;
};

export type ConsultaResultItem = {
	customerId: string;
	nome: string | null;
	status: CustomerStatus;
	enviadoEm: Date;
	serviceTitle: string;
	parceiroNome: string;
	acao: {
		id: string;
		nome: string;
		orgaos: ConsultaOrgao[];
	} | null;
};
