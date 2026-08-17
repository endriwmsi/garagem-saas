import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const markChangelogSeen = createServerFn({ method: "POST" })
	.middleware([authMiddleware])
	.handler(async ({ context }) => {
		await db
			.update(schema.user)
			.set({ lastSeenChangelogAt: new Date() })
			.where(eq(schema.user.id, context.user.id));
		return { success: true as const };
	});
