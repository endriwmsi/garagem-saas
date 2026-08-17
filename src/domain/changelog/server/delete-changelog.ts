import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { deleteChangelogSchema } from "../schemas/changelog";

export const deleteChangelog = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("conteudo:manage")])
	.validator(deleteChangelogSchema)
	.handler(async ({ data }) => {
		await db.delete(schema.changelog).where(eq(schema.changelog.id, data.id));
		return { success: true as const };
	});
