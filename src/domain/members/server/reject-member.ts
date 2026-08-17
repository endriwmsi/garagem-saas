import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { rejectMemberSchema } from "../schemas/member";

export const rejectMember = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("usuarios:approve")])
	.validator(rejectMemberSchema)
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
			.set({ banned: true, banReason: data.reason ?? "Cadastro rejeitado." })
			.where(eq(schema.user.id, data.userId));

		await db
			.delete(schema.session)
			.where(eq(schema.session.userId, data.userId));

		await logAudit({
			userId: context.user.id,
			action: "usuarios:reject",
			resource: "user",
			resourceId: data.userId,
			metadata: data.reason ? { reason: data.reason } : undefined,
		});

		return { success: true as const };
	});
