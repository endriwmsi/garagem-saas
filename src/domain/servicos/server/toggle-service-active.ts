import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { toggleServiceActiveSchema } from "../schemas/service";

export const toggleServiceActive = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("servicos:update")])
	.validator(toggleServiceActiveSchema)
	.handler(async ({ data }) => {
		const [service] = await db
			.update(schema.services)
			.set({ isActive: data.isActive })
			.where(eq(schema.services.id, data.id))
			.returning();

		if (!service) {
			throw new Error("Serviço não encontrado.");
		}

		return service;
	});
