import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { banSeatSchema } from "../schemas/seat";

// Desativar um seat = baní-lo — não há um flag de "ativo" separado no
// modelo (seção 4: "Desativar um seat libera a vaga imediatamente").
export const banSeat = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("seats:manage")])
	.validator(banSeatSchema)
	.handler(async ({ data, context }) => {
		const [target] = await db
			.select({ isOwner: schema.user.isOwner })
			.from(schema.user)
			.where(eq(schema.user.id, data.userId))
			.limit(1);

		if (target?.isOwner) {
			throw new Error("O Owner não pode ser desativado.");
		}

		await db
			.update(schema.user)
			.set({ banned: true })
			.where(eq(schema.user.id, data.userId));

		// Revoga imediatamente qualquer sessão ativa do seat banido — não
		// espera o maxAge do cookie cache vencer (seção 9.2).
		await db
			.delete(schema.session)
			.where(eq(schema.session.userId, data.userId));

		await logAudit({
			userId: context.user.id,
			action: "seats:ban",
			resource: "user",
			resourceId: data.userId,
		});

		return { success: true as const };
	});
