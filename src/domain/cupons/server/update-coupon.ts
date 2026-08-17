import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { updateCouponSchema } from "../schemas/coupon";

export const updateCoupon = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("financeiro:manage_coupons")])
	.validator(updateCouponSchema)
	.handler(async ({ data }) => {
		const [coupon] = await db
			.update(schema.coupon)
			.set({
				code: data.code.toUpperCase(),
				discountType: data.discountType,
				discountValue: data.discountValue,
				usageLimit: data.usageLimit,
				maxUsesPerUser: data.maxUsesPerUser,
				active: data.active,
				validFrom: data.validFrom ? new Date(data.validFrom) : null,
				validUntil: data.validUntil ? new Date(data.validUntil) : null,
			})
			.where(eq(schema.coupon.id, data.id))
			.returning();

		return coupon;
	});
