import { createServerFn } from "@tanstack/react-start";
import { and, eq } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const markAllNotificationsRead = createServerFn({ method: "POST" })
	.middleware([authMiddleware])
	.handler(async ({ context }) => {
		await db
			.update(schema.notification)
			.set({ read: true, readAt: new Date() })
			.where(
				and(
					eq(schema.notification.userId, context.user.id),
					eq(schema.notification.read, false),
				),
			);
		return { success: true as const };
	});
