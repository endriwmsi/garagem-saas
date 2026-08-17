import { createServerFn } from "@tanstack/react-start";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { createAnnouncementSchema } from "../schemas/announcement";

export const createAnnouncement = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("conteudo:manage")])
	.validator(createAnnouncementSchema)
	.handler(async ({ data, context }) => {
		const [announcement] = await db
			.insert(schema.announcement)
			.values({
				title: data.title,
				description: data.description,
				type: data.type,
				active: data.active,
				premiumOnly: data.premiumOnly,
			})
			.returning();

		await logAudit({
			userId: context.user.id,
			action: "conteudo:create_announcement",
			resource: "announcement",
			resourceId: announcement.id,
		});

		return announcement;
	});
