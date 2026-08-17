import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { updateAnnouncementSchema } from "../schemas/announcement";

export const updateAnnouncement = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("conteudo:manage")])
	.validator(updateAnnouncementSchema)
	.handler(async ({ data, context }) => {
		const [announcement] = await db
			.update(schema.announcement)
			.set({
				title: data.title,
				description: data.description,
				type: data.type,
				active: data.active,
				premiumOnly: data.premiumOnly,
			})
			.where(eq(schema.announcement.id, data.id))
			.returning();

		await logAudit({
			userId: context.user.id,
			action: "conteudo:update_announcement",
			resource: "announcement",
			resourceId: announcement.id,
		});

		return announcement;
	});
