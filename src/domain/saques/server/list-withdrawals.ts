import { createServerFn } from "@tanstack/react-start";
import { desc, eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const listWithdrawals = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("financeiro:read")])
	.handler(async () => {
		return db
			.select({
				id: schema.withdrawal.id,
				userId: schema.withdrawal.userId,
				userName: schema.user.name,
				amountInCents: schema.withdrawal.amountInCents,
				status: schema.withdrawal.status,
				requestedAt: schema.withdrawal.requestedAt,
				processedAt: schema.withdrawal.processedAt,
				notes: schema.withdrawal.notes,
			})
			.from(schema.withdrawal)
			.innerJoin(schema.user, eq(schema.withdrawal.userId, schema.user.id))
			.orderBy(desc(schema.withdrawal.requestedAt));
	});
