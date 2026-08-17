import { createServerFn } from "@tanstack/react-start";
import { desc, eq } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const listMyNotifications = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.handler(async ({ context }) => {
		return db
			.select()
			.from(schema.notification)
			.where(eq(schema.notification.userId, context.user.id))
			.orderBy(desc(schema.notification.createdAt))
			.limit(30);
	});
