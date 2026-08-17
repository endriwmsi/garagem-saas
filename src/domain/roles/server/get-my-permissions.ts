import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import type { RolePermissions } from "#/core/auth/permissions";
import {
	getCachedRolePermissions,
	setCachedRolePermissions,
} from "#/core/cache";
import { db, schema } from "#/core/db";

/**
 * Permissões resolvidas do usuário logado — usado pelo sidebar (NavMain)
 * para decidir quais links de admin mostrar a um seat (seção 6: nunca
 * confiar só na UI, mas esconder o que ele não pode acessar evita cliques
 * que só terminam em FORBIDDEN). Mesmo caminho de cache do
 * `requirePermission` (KV com fallback pro banco).
 */
export const getMyPermissions = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.handler(async ({ context }) => {
		const { user } = context;

		if (user.accountType !== "seat") {
			return { isOwner: false, permissions: null as RolePermissions | null };
		}

		if (user.isOwner) {
			return { isOwner: true, permissions: null as RolePermissions | null };
		}

		if (!user.roleId) {
			return { isOwner: false, permissions: null as RolePermissions | null };
		}

		let permissions = await getCachedRolePermissions(user.roleId);

		if (!permissions) {
			const [roleRow] = await db
				.select({ permissions: schema.role.permissions })
				.from(schema.role)
				.where(eq(schema.role.id, user.roleId))
				.limit(1);

			permissions = roleRow?.permissions ?? null;
			if (permissions) {
				await setCachedRolePermissions(user.roleId, permissions);
			}
		}

		return { isOwner: false, permissions };
	});
