// Statements de access control (seção 5.2). Isto é só o *shape* TypeScript da
// coluna `role.permissions` (jsonb) — não é a API de access-control do plugin
// `admin` do Better Auth. Roles são linhas de banco, editáveis em runtime por
// um seat; ver a decisão de RBAC no plano de implementação.
export const statements = {
	envios: ["read", "process", "export", "delete", "notify"],
	servicos: ["read", "create", "update", "delete"],
	usuarios: ["read", "approve", "update", "ban", "delete", "export"],
	seats: ["read", "manage"],
	acoes: ["read", "manage"],
	financeiro: ["read", "approve_withdrawals", "manage_coupons"],
	fichas: ["read", "process"],
	conteudo: ["manage"],
	relatorios: ["read"],
	configuracoes: ["manage"],
	planos: ["read", "manage"],
	assinaturas: ["manage"],
	rede: ["read", "manage_prices"],
	aulas: ["read", "manage"],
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
