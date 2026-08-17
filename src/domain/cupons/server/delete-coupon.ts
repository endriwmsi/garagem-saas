import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { deleteCouponSchema } from "../schemas/coupon";

export const deleteCoupon = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("financeiro:manage_coupons")])
	.validator(deleteCouponSchema)
	.handler(async ({ data }) => {
		const [coupon] = await db
			.select({ usageCount: schema.coupon.usageCount })
			.from(schema.coupon)
			.where(eq(schema.coupon.id, data.id))
			.limit(1);

		// coupon_usage referencia o cupom sem cascade — um cupom já usado não
		// pode ser apagado (perderia o histórico de desconto dos envios).
		// Desativar (active=false) é o caminho para "removê-lo" de uso futuro.
		if (coupon && coupon.usageCount > 0) {
			throw new Error(
				"Este cupom já foi usado e não pode ser excluído. Desative-o em vez disso.",
			);
		}

		await db.delete(schema.coupon).where(eq(schema.coupon.id, data.id));
		return { success: true as const };
	});
