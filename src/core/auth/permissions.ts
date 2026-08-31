// Statements de access control. Isto é só o *shape* TypeScript da coluna
// `role.permissions` (jsonb) — não é a API de access-control do plugin
// `admin` do Better Auth. Roles são linhas de banco, editáveis em runtime por
// um usuário com `seats:manage` (ver `src/domain/roles`).
export const statements = {
	// Domínios do negócio novo (oficina) — Fases 2 a 10 do plano de
	// implementação vão preencher o código por trás de cada um.
	clientes: ["read", "create", "update", "delete"],
	veiculos: ["read", "create", "update", "delete"],
	ordens_servico: ["read", "create", "update", "delete", "approve", "notify"],
	pecas: ["read", "create", "update", "delete"],
	estoque: ["read", "manage"],
	crm: ["read", "manage"],
	automacoes: ["read", "manage"],
	equipe: ["read", "create", "update", "delete", "manage_salario"],

	// Infra genérica, herdada do abyo-platform sem mudança de escopo.
	servicos: ["read", "create", "update", "delete"],
	seats: ["read", "manage"],
	conteudo: ["manage"],
	relatorios: ["read"],
	configuracoes: ["manage"],
	financeiro: ["read", "manage"],
} as const satisfies Record<string, readonly string[]>;

export type Resource = keyof typeof statements;
export type Action<R extends Resource> = (typeof statements)[R][number];
export type PermissionString = {
	[R in Resource]: `${R}:${Action<R>}`;
}[Resource];

export type RolePermissions = Partial<Record<Resource, readonly string[]>>;

/**
 * Checa se um conjunto de permissões de role (o jsonb de `role.permissions`,
 * vindo do cache KV ou do banco) autoriza `"recurso:acao"`.
 */
export function hasPermission(
	rolePermissions: RolePermissions | null | undefined,
	permission: PermissionString,
): boolean {
	if (!rolePermissions) return false;
	const [resource, action] = permission.split(":") as [Resource, string];
	const allowed = rolePermissions[resource];
	return Array.isArray(allowed) && allowed.includes(action);
}
