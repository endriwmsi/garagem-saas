import { createServerFn } from "@tanstack/react-start";
import { and, count, eq } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const getUnreadNotificationCount = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.handler(async ({ context }) => {
		const [{ value }] = await db
			.select({ value: count() })
			.from(schema.notification)
			.where(
				and(
					eq(schema.notification.userId, context.user.id),
					eq(schema.notification.read, false),
				),
			);
		return value;
	});
