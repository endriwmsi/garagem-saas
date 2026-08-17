import { createServerFn } from "@tanstack/react-start";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { requireCreationAllowed } from "#/core/license/cycle";
import { couponSchema } from "../schemas/coupon";

export const createCoupon = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("financeiro:manage_coupons")])
	.validator(couponSchema)
	.handler(async ({ data, context }) => {
		await requireCreationAllowed();

		const [coupon] = await db
			.insert(schema.coupon)
			.values({
				code: data.code.toUpperCase(),
				discountType: data.discountType,
				discountValue: data.discountValue,
				usageLimit: data.usageLimit,
				maxUsesPerUser: data.maxUsesPerUser,
				active: data.active,
				validFrom: data.validFrom ? new Date(data.validFrom) : null,
				validUntil: data.validUntil ? new Date(data.validUntil) : null,
				createdBy: context.user.id,
			})
			.returning();

		return coupon;
	});
