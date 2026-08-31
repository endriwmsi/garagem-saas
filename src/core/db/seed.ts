import { statements } from "#/core/auth/permissions";
import { db, schema } from "./index";

type Permissions = Record<string, string[]>;

function allPermissions(): Permissions {
	return Object.fromEntries(
		Object.entries(statements).map(([resource, actions]) => [
			resource,
			[...actions],
		]),
	);
}

// Roles padrão da oficina — isSystem: true, não editáveis via CRUD de roles.
// Owner/Técnico usam allPermissions() para nunca ficarem desatualizados
// quando um recurso novo entra em `statements`
// (src/core/auth/permissions.ts); as demais são explícitas porque cada uma
// cobre só uma fatia do negócio.
export const DEFAULT_ROLES = [
	{
		// allPermissions(): literalmente todo `resource:action` de `statements`.
		name: "Owner",
		description: "Acesso irrestrito à instalação.",
		permissions: allPermissions(),
		isSystem: true,
	},
	{
		// allPermissions(): mesmo acesso irrestrito do Owner. Role reservada
		// para suporte técnico da plataforma investigar problemas na instalação.
		name: "Técnico",
		description: "Acesso irrestrito para suporte técnico da plataforma.",
		permissions: allPermissions(),
		isSystem: true,
	},
	{
		// Diagnostica, monta orçamento e executa OS. Vê o cliente/veículo/peça
		// envolvidos, não vê salário de ninguém nem dados financeiros da
		// oficina como um todo.
		name: "Mecânico",
		description: "Diagnostica, monta orçamento e executa ordens de serviço.",
		permissions: {
			ordens_servico: ["read", "update"],
			veiculos: ["read"],
			clientes: ["read"],
			pecas: ["read"],
			servicos: ["read"],
		},
		isSystem: true,
	},
	{
		// equipe:* pra editar cargo/salário/valor-hora; seats:read só pra
		// enxergar a lista de contas (nome/e-mail/role) — sem seats:manage,
		// não convida nem desativa ninguém, isso continua exclusivo do Owner.
		// Não vê OS nem dado financeiro de faturamento da oficina.
		name: "RH",
		description: "Gerencia a equipe: cadastro, cargo e remuneração.",
		permissions: {
			equipe: [...statements.equipe],
			seats: ["read"],
		},
		isSystem: true,
	},
	{
		// Faturamento/custo da oficina + acompanha OS pra saber o que gerou
		// receita, sem poder editar a OS em si.
		name: "Financeiro",
		description: "Acompanha faturamento e custos da oficina.",
		permissions: {
			financeiro: [...statements.financeiro],
			ordens_servico: ["read"],
			relatorios: ["read"],
		},
		isSystem: true,
	},
	{
		// Peças e saldo de estoque + acompanha OS pra saber o que foi
		// reservado/baixado.
		name: "Estoque",
		description: "Gerencia peças e controle de estoque.",
		permissions: {
			pecas: [...statements.pecas],
			estoque: [...statements.estoque],
			ordens_servico: ["read"],
		},
		isSystem: true,
	},
] as const satisfies ReadonlyArray<{
	name: string;
	description: string;
	permissions: Permissions;
	isSystem: true;
}>;

/**
 * Semeia as roles padrão da instalação. Só é chamado pelo wizard de setup
 * (`/setup`), que já garante banco vazio antes — não precisa ser idempotente.
 */
export async function seedDefaultRoles() {
	return db
		.insert(schema.role)
		.values([...DEFAULT_ROLES])
		.returning();
}

// Estágios padrão do funil de OS (Fase 7/8) — a oficina reordena/renomeia
// depois pela tela de CRM, isso aqui é só o ponto de partida.
export const DEFAULT_ESTAGIOS = [
	{ nome: "Recebido", ordem: 0, cor: "#6b7280" },
	{ nome: "Diagnóstico", ordem: 1, cor: "#3b82f6" },
	{ nome: "Aguardando aprovação", ordem: 2, cor: "#f59e0b" },
	{ nome: "Em execução", ordem: 3, cor: "#8b5cf6" },
	{ nome: "Pronto", ordem: 4, cor: "#10b981", liberaMecanico: true },
	{ nome: "Entregue", ordem: 5, cor: "#059669" },
] as const;

/**
 * Semeia os estágios padrão do funil de OS. Mesma regra de `seedDefaultRoles`
 * — só roda no wizard `/setup`, banco garantidamente vazio antes.
 */
export async function seedDefaultEstagios() {
	return db
		.insert(schema.estagioFunil)
		.values([...DEFAULT_ESTAGIOS])
		.returning();
}
