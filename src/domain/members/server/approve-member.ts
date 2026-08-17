import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { requireUserCapacity } from "#/core/license/capacity";
import { approveMemberSchema } from "../schemas/member";

// Segundo ponto de enforcement de `maxUsers` (o primeiro é no cadastro, em
// `register-member.ts`) — a licença pode ter mudado de capacidade entre o
// cadastro e a aprovação.
export const approveMember = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("usuarios:approve")])
	.validator(approveMemberSchema)
	.handler(async ({ data, context }) => {
		await requireUserCapacity();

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
			.set({ approved: true })
			.where(eq(schema.user.id, data.userId));

		await logAudit({
			userId: context.user.id,
			action: "usuarios:approve",
			resource: "user",
			resourceId: data.userId,
		});

		return { success: true as const };
	});
