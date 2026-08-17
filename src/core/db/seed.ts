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

function allExcept(...resources: Array<keyof typeof statements>): Permissions {
	const permissions = allPermissions();
	for (const resource of resources) {
		delete permissions[resource];
	}
	return permissions;
}

function readOnlyPermissions(): Permissions {
	return Object.fromEntries(
		Object.entries(statements).map(([resource, actions]) => [
			resource,
			(actions as readonly string[]).includes("read") ? ["read"] : [],
		]),
	);
}

// Roles padrão (seção 5.2) — isSystem: true, não editáveis via CRUD de roles
// (Fase 3). Owner/Admin/Visualizador usam os helpers acima (allPermissions,
// allExcept, readOnlyPermissions) para nunca ficarem desatualizados quando um
// recurso novo entra em `statements` (core/auth/permissions.ts) — o resultado
// final de cada um está documentado abaixo por extenso, já que o código só
// mostra a regra ("tudo, exceto X"), não a lista resultante.
export const DEFAULT_ROLES = [
	{
		// allPermissions(): literalmente todo `resource:action` de `statements`.
		// envios:read/process/export/delete/notify · servicos:read/create/update/delete ·
		// usuarios:read/approve/update/ban/delete/export · seats:read/manage ·
		// acoes:read/manage · financeiro:read/approve_withdrawals/manage_coupons ·
		// fichas:read/process · conteudo:manage · relatorios:read ·
		// configuracoes:manage · planos:read/manage · assinaturas:manage ·
		// rede:read/manage_prices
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
		// allExcept("seats", "configuracoes"): tudo que o Owner tem, MENOS
		// seats:read/manage (convidar/remover seats é decisão do Owner) e
		// configuracoes:manage (nome/logo/cor da instalação).
		name: "Admin",
		description:
			"Acesso total, exceto gestão de seats e configurações da instalação.",
		permissions: allExcept("seats", "configuracoes"),
		isSystem: true,
	},
	{
		// Explícito (não usa helper): envios:read/process/export/delete/notify ·
		// fichas:read/process · acoes:read (só acompanha campanhas, não cria/edita)
		// · usuarios:read (só consulta cadastro, não aprova/bane).
		name: "Operador",
		description: "Processa envios e fichas, acompanha campanhas.",
		permissions: {
			envios: [...statements.envios],
			fichas: [...statements.fichas],
			acoes: ["read"],
			usuarios: ["read"],
		},
		isSystem: true,
	},
	{
		// Explícito (não usa helper): financeiro:read/approve_withdrawals/
		// manage_coupons (aprova saque e cria/edita cupom — os dois recursos
		// vivem sob "financeiro", não são resources separados) ·
		// relatorios:read · usuarios:read (consulta, não aprova/bane) ·
		// planos:read (vê os planos, não cria/edita — isso é Admin/Owner).
		name: "Financeiro",
		description:
			"Aprova saques, gerencia cupons e acompanha relatórios financeiros.",
		permissions: {
			financeiro: [...statements.financeiro],
			relatorios: ["read"],
			usuarios: ["read"],
			planos: ["read"],
		},
		isSystem: true,
	},
	{
		// readOnlyPermissions(): para cada resource de `statements` que tem uma
		// action "read", concede só essa ("write" nunca entra aqui). Resources
		// sem "read" (ex.: conteudo, que só tem "manage") ficam com []  — ou
		// seja, Visualizador NÃO acessa o CRUD de changelog/feedback, só o que
		// tem uma ação de leitura dedicada: envios:read · servicos:read ·
		// usuarios:read · seats:read · acoes:read · financeiro:read ·
		// fichas:read · relatorios:read · planos:read · rede:read.
		name: "Visualizador",
		description: "Apenas leitura em todos os módulos.",
		permissions: readOnlyPermissions(),
		isSystem: true,
	},
] as const satisfies ReadonlyArray<{
	name: string;
	description: string;
	permissions: Permissions;
	isSystem: true;
}>;

/**
 * Semeia as 6 roles padrão da instalação. Só é chamado pelo wizard de setup
 * (`/setup`), que já garante banco vazio antes — não precisa ser idempotente.
 */
export async function seedDefaultRoles() {
	return db
		.insert(schema.role)
		.values([...DEFAULT_ROLES])
		.returning();
}
