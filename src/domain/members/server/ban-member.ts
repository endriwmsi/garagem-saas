import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { banMemberSchema } from "../schemas/member";

// Distinto de reject-member.ts (que bane um cadastro ainda pendente, sob
// `usuarios:approve`) — este é para banir um member já aprovado, sob
// `usuarios:ban` (seção 6, ação de moderação própria).
export const banMember = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("usuarios:ban")])
	.validator(banMemberSchema)
	.handler(async ({ data, context }) => {
		const [target] = await db
			.select({ accountType: schema.user.accountType })
			.from(schema.user)
			.where(eq(schema.user.id, data.userId))
			.limit(1);

		if (!target || target.accountType !== "member") {
			throw new Error("Usuário não encontrado.");
		}

		await db
			.update(schema.user)
			.set({ banned: true, banReason: data.reason })
			.where(eq(schema.user.id, data.userId));

		// Invalida sessão ativa na hora — não espera o maxAge do cookie cache
		// vencer (seção 9.2).
		await db
			.delete(schema.session)
			.where(eq(schema.session.userId, data.userId));

		await logAudit({
			userId: context.user.id,
			action: "usuarios:ban",
			resource: "user",
			resourceId: data.userId,
			metadata: data.reason ? { reason: data.reason } : undefined,
		});

		return { success: true as const };
	});
