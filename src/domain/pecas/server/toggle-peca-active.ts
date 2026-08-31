import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { togglePecaActiveSchema } from "../schemas/peca";

export const togglePecaActive = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("pecas:update")])
	.validator(togglePecaActiveSchema)
	.handler(async ({ data }) => {
		const [peca] = await db
			.update(schema.peca)
			.set({ isActive: data.isActive })
			.where(eq(schema.peca.id, data.id))
			.returning();

		if (!peca) {
			throw new Error("Peça não encontrada.");
		}

		return peca;
	});
