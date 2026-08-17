import { and, count, eq } from "drizzle-orm";
import { db, schema } from "#/core/db";

/**
 * Validação de uso do cupom no momento da criação do envio (seção 5.10). O
 * CRUD administrativo completo de cupom fica para a Fase 6 — esta função já
 * é necessária aqui porque desconto de cupom é aplicado na criação do envio.
 */
export async function validateCoupon(
	code: string,
	userId: string,
	subtotalInCents: number,
): Promise<{ couponId: string; discountAmountInCents: number }> {
	const [coupon] = await db
		.select()
		.from(schema.coupon)
		.where(eq(schema.coupon.code, code))
		.limit(1);

	if (!coupon || !coupon.active) {
		throw new Error("Cupom inválido.");
	}

	const now = new Date();
	if (coupon.validFrom && now < coupon.validFrom) {
		throw new Error("Cupom ainda não está válido.");
	}
	if (coupon.validUntil && now > coupon.validUntil) {
		throw new Error("Cupom expirado.");
	}
	if (coupon.usageLimit !== null && coupon.usageCount >= coupon.usageLimit) {
		throw new Error("Cupom atingiu o limite de usos.");
	}

	if (coupon.maxUsesPerUser !== null) {
		const [{ value: userUsage }] = await db
			.select({ value: count() })
			.from(schema.couponUsage)
			.where(
				and(
					eq(schema.couponUsage.couponId, coupon.id),
					eq(schema.couponUsage.userId, userId),
				),
			);

		if (userUsage >= coupon.maxUsesPerUser) {
			throw new Error("Você já usou este cupom o máximo de vezes permitido.");
		}
	}

	const discountAmountInCents =
		coupon.discountType === "fixed"
			? Math.min(coupon.discountValue, subtotalInCents)
			: Math.round((subtotalInCents * coupon.discountValue) / 10000);

	return { couponId: coupon.id, discountAmountInCents };
}
