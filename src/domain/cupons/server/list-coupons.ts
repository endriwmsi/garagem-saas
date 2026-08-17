import { createServerFn } from "@tanstack/react-start";
import { desc } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const listCoupons = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("financeiro:read")])
	.handler(async () => {
		return db
			.select()
			.from(schema.coupon)
			.orderBy(desc(schema.coupon.createdAt));
	});
