import { createServerFn } from "@tanstack/react-start";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const unsubscribePush = createServerFn({ method: "POST" })
	.middleware([authMiddleware])
	.validator(z.object({ endpoint: z.string().url() }))
	.handler(async ({ data, context }) => {
		await db
			.delete(schema.pushSubscription)
			.where(
				and(
					eq(schema.pushSubscription.endpoint, data.endpoint),
					eq(schema.pushSubscription.userId, context.user.id),
				),
			);

		return { success: true as const };
	});
