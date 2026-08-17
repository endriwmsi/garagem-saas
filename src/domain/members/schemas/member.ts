import { z } from "zod";

export const registerMemberSchema = z.object({
	name: z.string().min(2, "Informe seu nome."),
	email: z.email("E-mail inválido."),
	password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres."),
	phone: z.string().min(1, "Informe seu telefone."),
	cpf: z.string().length(11, "CPF deve ter 11 dígitos."),
	cnpj: z.string().length(14, "CNPJ deve ter 14 dígitos."),
	street: z.string().min(1, "Informe o logradouro."),
	number: z.string().min(1, "Informe o número."),
	complement: z.string().optional(),
	neighborhood: z.string().min(1, "Informe o bairro."),
	city: z.string().min(1, "Informe a cidade."),
	cep: z.string().length(8, "CEP deve ter 8 dígitos."),
	referredBy: z.string().optional(),
});
export type RegisterMemberInput = z.infer<typeof registerMemberSchema>;

export const approveMemberSchema = z.object({ userId: z.string().min(1) });
export const rejectMemberSchema = z.object({
	userId: z.string().min(1),
	reason: z.string().optional(),
});
export const banMemberSchema = z.object({
	userId: z.string().min(1),
	reason: z.string().optional(),
});
export const unbanMemberSchema = z.object({ userId: z.string().min(1) });
export const deleteMemberSchema = z.object({ userId: z.string().min(1) });

// "none" = nunca teve assinatura criada (member cadastrado antes de existir
// qualquer plano — ver bootstrap em getSubscriptionAccess).
export const subscriptionStatusFilterValues = [
	"all",
	"none",
	"trial",
	"pending",
	"active",
	"past_due",
	"canceled",
	"expired",
] as const;

// Estado da tabela de usuários vive na URL (seção 2 — "Tabelas com estado na
// URL"), não em useState: link compartilhável, botão voltar funciona, refresh
// não perde o filtro.
export const listMembersSearchSchema = z.object({
	search: z.string().catch(""),
	status: z.enum(["all", "approved", "pending", "banned"]).catch("all"),
	subscriptionStatus: z.enum(subscriptionStatusFilterValues).catch("all"),
	planId: z.string().catch("all"),
	sort: z
		.enum(["name_asc", "name_desc", "last_login_desc", "created_desc"])
		.catch("created_desc"),
	page: z.number().int().min(1).catch(1),
	pageSize: z.number().int().min(1).max(100).catch(20),
});
export type ListMembersSearch = z.infer<typeof listMembersSearchSchema>;
