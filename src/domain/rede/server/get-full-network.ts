import { createServerFn } from "@tanstack/react-start";
import { requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { buildForest } from "../lib/build-tree";

// Árvore completa da instalação (seats + members) para a tela administrativa
// "Rede de Indicações" — sem filtro de escopo, diferente de `getMyNetwork`.
export const getFullNetwork = createServerFn({ method: "GET" })
	.middleware([requirePermission("rede:read")])
	.handler(async () => {
		const users = await db
			.select({
				id: schema.user.id,
				name: schema.user.name,
				email: schema.user.email,
				accountType: schema.user.accountType,
				referralCode: schema.user.referralCode,
				referredBy: schema.user.referredBy,
				approved: schema.user.approved,
				banned: schema.user.banned,
				createdAt: schema.user.createdAt,
			})
			.from(schema.user);

		return { tree: buildForest(users), total: users.length };
	});
