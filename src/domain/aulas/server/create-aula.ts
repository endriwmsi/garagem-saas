import { createServerFn } from "@tanstack/react-start";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { requireCreationAllowed } from "#/core/license/cycle";
import { createAulaSchema } from "../schemas/aula";

export const createAula = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("aulas:manage")])
	.validator(createAulaSchema)
	.handler(async ({ data, context }) => {
		await requireCreationAllowed();

		const [aula] = await db
			.insert(schema.videoAula)
			.values({
				title: data.title,
				youtubeUrl: data.youtubeUrl,
				description: data.description || null,
				order: data.order,
				active: data.active,
				seatOnly: data.seatOnly,
				createdById: context.user.id,
			})
			.returning();

		await logAudit({
			userId: context.user.id,
			action: "aulas:create",
			resource: "video_aula",
			resourceId: aula.id,
		});

		return aula;
	});
