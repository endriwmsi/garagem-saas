import { createServerFn } from "@tanstack/react-start";
import { desc, eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const listFeedback = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("conteudo:manage")])
	.handler(async () => {
		return db
			.select({
				id: schema.feedback.id,
				type: schema.feedback.type,
				content: schema.feedback.content,
				createdAt: schema.feedback.createdAt,
				userName: schema.user.name,
			})
			.from(schema.feedback)
			.leftJoin(schema.user, eq(schema.feedback.userId, schema.user.id))
			.orderBy(desc(schema.feedback.createdAt));
	});
