import { createServerFn } from "@tanstack/react-start";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const markNotificationRead = createServerFn({ method: "POST" })
	.middleware([authMiddleware])
	.validator(z.object({ id: z.string().min(1) }))
	.handler(async ({ data, context }) => {
		await db
			.update(schema.notification)
			.set({ read: true, readAt: new Date() })
			.where(
				and(
					eq(schema.notification.id, data.id),
					eq(schema.notification.userId, context.user.id),
				),
			);
		return { success: true as const };
	});
