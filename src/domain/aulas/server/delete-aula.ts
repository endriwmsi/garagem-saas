import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { deleteAulaSchema } from "../schemas/aula";

export const deleteAula = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("aulas:manage")])
	.validator(deleteAulaSchema)
	.handler(async ({ data, context }) => {
		await db.delete(schema.videoAula).where(eq(schema.videoAula.id, data.id));

		await logAudit({
			userId: context.user.id,
			action: "aulas:delete",
			resource: "video_aula",
			resourceId: data.id,
		});

		return { success: true as const };
	});
