import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { unbanMemberSchema } from "../schemas/member";

// Reverte banMember.ts, sob a mesma permissão `usuarios:ban` (moderação).
export const unbanMember = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("usuarios:ban")])
	.validator(unbanMemberSchema)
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
			.set({ banned: false, banReason: null })
			.where(eq(schema.user.id, data.userId));

		await logAudit({
			userId: context.user.id,
			action: "usuarios:unban",
			resource: "user",
			resourceId: data.userId,
		});

		return { success: true as const };
	});
