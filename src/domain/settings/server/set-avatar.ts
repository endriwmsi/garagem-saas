import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { setAvatarSchema } from "../schemas/settings";

export const setAvatar = createServerFn({ method: "POST" })
	.middleware([authMiddleware])
	.validator(setAvatarSchema)
	.handler(async ({ data, context }) => {
		await db
			.update(schema.user)
			.set({ image: data.imageUrl })
			.where(eq(schema.user.id, context.user.id));
		return { success: true as const };
	});
