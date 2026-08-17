import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { updateAulaSchema } from "../schemas/aula";

export const updateAula = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("aulas:manage")])
	.validator(updateAulaSchema)
	.handler(async ({ data, context }) => {
		const [aula] = await db
			.update(schema.videoAula)
			.set({
				title: data.title,
				youtubeUrl: data.youtubeUrl,
				description: data.description || null,
				order: data.order,
				active: data.active,
				seatOnly: data.seatOnly,
			})
			.where(eq(schema.videoAula.id, data.id))
			.returning();

		if (!aula) {
			throw new Error("Vídeo não encontrado.");
		}

		await logAudit({
			userId: context.user.id,
			action: "aulas:update",
			resource: "video_aula",
			resourceId: aula.id,
		});

		return aula;
	});
