import * as XLSX from "xlsx";
import type { getMembersForExport } from "../server/get-members-for-export";

type ExportData = Awaited<ReturnType<typeof getMembersForExport>>;

const SUBSCRIPTION_STATUS_LABEL: Record<string, string> = {
	trial: "Teste",
	pending: "Aguardando pagamento",
	active: "Ativa",
	past_due: "Atrasada",
	canceled: "Cancelada",
	expired: "Expirada",
};

function formatDate(value: Date | string | null): string {
	if (!value) return "";
	return new Date(value).toLocaleDateString("pt-BR");
}

/**
 * Monta e baixa a planilha no client (mesmo padrão de
 * `fichas/lib/build-extraction.ts` — SheetJS roda no browser, nunca no
 * Worker).
 */
export function buildAndDownloadMembersExport(members: ExportData): void {
	const rows = members.map((member) => ({
		Nome: member.name,
		"E-mail": member.email,
		Telefone: member.phone ?? "",
		CPF: member.cpf ?? "",
		CNPJ: member.cnpj ?? "",
		Endereço: member.street ?? "",
		Número: member.number ?? "",
		Complemento: member.complement ?? "",
		Bairro: member.neighborhood ?? "",
		Cidade: member.city ?? "",
		UF: member.uf ?? "",
		CEP: member.cep ?? "",
		Status: member.banned
			? "Banido"
			: member.approved
				? "Aprovado"
				: "Pendente",
		"Motivo do banimento": member.banReason ?? "",
		"Código de indicação": member.referralCode,
		"Indicado por": member.referrerName ?? "",
		"E-mail de quem indicou": member.referrerEmail ?? "",
		"Comissões suspensas": member.commissionsSuspended ? "Sim" : "Não",
		"Chave PIX": member.pixKey ?? "",
		Plano: member.planName ?? "",
		"Status da assinatura": member.subscriptionStatus
			? (SUBSCRIPTION_STATUS_LABEL[member.subscriptionStatus] ??
				member.subscriptionStatus)
			: "Sem assinatura",
		"Vencimento da assinatura": formatDate(member.subscriptionEndDate),
		"Último acesso": formatDate(member.lastLoginAt),
		"Cadastrado em": formatDate(member.createdAt),
	}));

	const worksheet = XLSX.utils.json_to_sheet(rows);
	const workbook = XLSX.utils.book_new();
	XLSX.utils.book_append_sheet(workbook, worksheet, "Usuários");

	XLSX.writeFile(workbook, "usuarios.xlsx");
}
