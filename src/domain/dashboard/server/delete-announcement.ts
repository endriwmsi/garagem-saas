import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { deleteAnnouncementSchema } from "../schemas/announcement";

export const deleteAnnouncement = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("conteudo:manage")])
	.validator(deleteAnnouncementSchema)
	.handler(async ({ data, context }) => {
		await db
			.delete(schema.announcement)
			.where(eq(schema.announcement.id, data.id));

		await logAudit({
			userId: context.user.id,
			action: "conteudo:delete_announcement",
			resource: "announcement",
			resourceId: data.id,
		});

		return { success: true };
	});
