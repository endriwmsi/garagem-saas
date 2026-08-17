import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { eq } from "drizzle-orm";
import {
	getCachedRolePermissions,
	setCachedRolePermissions,
} from "#/core/cache";
import { db, schema } from "#/core/db";
import { isBanned } from "./ban";
import { auth } from "./config";
import {
	hasPermission,
	type PermissionString,
	type RolePermissions,
} from "./permissions";

/**
 * Resolve a sessão a partir do cookie da requisição e expõe `context.user` /
 * `context.session` para a server function. Fonte da verdade de autenticação
 * — toda server function protegida encadeia este middleware primeiro.
 */
export const authMiddleware = createMiddleware({ type: "function" }).server(
	async ({ next }) => {
		const request = getRequest();
		const result = await auth.api.getSession({ headers: request.headers });

		if (!result?.user) {
			throw new Error("UNAUTHORIZED");
		}

		// Sessão pode ter sobrevivido ao banimento (cookie cache, seção 9.2) ou
		// ser nova (login não checa `banned` — ver `ban.ts`) — revoga aqui, na
		// borda que toda server function protegida atravessa.
		if (isBanned(result.user)) {
			await db
				.delete(schema.session)
				.where(eq(schema.session.id, result.session.id));
			throw new Error("BANNED");
		}

		return next({
			context: { user: result.user, session: result.session },
		});
	},
);

/**
 * Fonte da verdade de autorização (seção 6) — nunca confiar só na rota/UI.
 * O Owner tem todas as permissões implicitamente; demais seats são checados
 * contra `role.permissions`. Members não têm `roleId` e nunca passam aqui.
 *
 * Lê a role do cache no Workers KV primeiro (seção 9.3) — write-through:
 * quem grava `role.permissions` também grava no KV na mesma operação
 * (create/update-role.ts), então isto normalmente é um cache hit. Em caso de
 * miss (cache nunca populado, ou vazio por algum motivo), cai pro banco e
 * popula o cache pra próxima leitura — nunca fica preso sem servir a
 * permissão certa só porque o KV está frio.
 */
export function requirePermission(permission: PermissionString) {
	return createMiddleware({ type: "function" })
		.middleware([authMiddleware])
		.server(async ({ context, next }) => {
			const { user } = context;

			if (user.isOwner) {
				return next();
			}

			if (!user.roleId) {
				throw new Error("FORBIDDEN");
			}

			let permissions: RolePermissions | null = await getCachedRolePermissions(
				user.roleId,
			);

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

			if (!hasPermission(permissions, permission)) {
				throw new Error("FORBIDDEN");
			}

			return next();
		});
}
