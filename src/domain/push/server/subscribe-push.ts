import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const subscribePush = createServerFn({ method: "POST" })
	.middleware([authMiddleware])
	.validator(
		z.object({
			endpoint: z.string().url(),
			keys: z.object({
				p256dh: z.string().min(1),
				auth: z.string().min(1),
			}),
			userAgent: z.string().optional(),
		}),
	)
	.handler(async ({ data, context }) => {
		await db
			.insert(schema.pushSubscription)
			.values({
				userId: context.user.id,
				endpoint: data.endpoint,
				p256dh: data.keys.p256dh,
				auth: data.keys.auth,
				userAgent: data.userAgent,
			})
			.onConflictDoUpdate({
				target: schema.pushSubscription.endpoint,
				set: {
					userId: context.user.id,
					p256dh: data.keys.p256dh,
					auth: data.keys.auth,
					userAgent: data.userAgent,
				},
			});

		return { success: true as const };
	});
