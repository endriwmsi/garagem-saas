import { env } from "cloudflare:workers";
import type { RolePermissions } from "#/core/auth/permissions";
import { CHANGELOG_LATEST_KEY, roleCacheKey } from "./keys";

/**
 * Wrapper tipado sobre o binding `CACHE_KV` (seção 9.1/9.3) — acessado via
 * `cloudflare:workers` em vez de passar `env` por parâmetro em toda
 * `createServerFn`; funciona em qualquer módulo, em qualquer isolate/PoP que
 * atenda a requisição (não é um `Map` em memória por isolate). Só resolve
 * dentro do runtime do Worker (`wrangler dev`/deploy) — scripts `tsx`
 * standalone não conseguem importar este módulo.
 */
function kv(): KVNamespace {
	return env.CACHE_KV;
}

/**
 * Cache de `role.permissions` (seção 5.2/9.3). Lido pelo `requirePermission`
 * em toda checagem de autorização — write-through: quem grava a role no
 * banco (create/update-role.ts) também grava aqui na mesma operação.
 */
export async function getCachedRolePermissions(
	roleId: string,
): Promise<RolePermissions | null> {
	return kv().get<RolePermissions>(roleCacheKey(roleId), "json");
}

export async function setCachedRolePermissions(
	roleId: string,
	permissions: RolePermissions,
): Promise<void> {
	await kv().put(roleCacheKey(roleId), JSON.stringify(permissions));
}

export async function invalidateCachedRolePermissions(
	roleId: string,
): Promise<void> {
	await kv().delete(roleCacheKey(roleId));
}

/**
 * `publishedAt` do changelog mais recente (seção 9.3) — escrito por
 * write-through quando um seat publica um changelog novo, lido pelo
 * `beforeLoad` da área autenticada para decidir "tem novidade?" sem
 * `SELECT MAX(publishedAt)` a cada carregamento de página.
 */
export async function getCachedChangelogLatest(): Promise<Date | null> {
	const value = await kv().get(CHANGELOG_LATEST_KEY);
	return value ? new Date(value) : null;
}

export async function setCachedChangelogLatest(
	publishedAt: Date,
): Promise<void> {
	await kv().put(CHANGELOG_LATEST_KEY, publishedAt.toISOString());
}
