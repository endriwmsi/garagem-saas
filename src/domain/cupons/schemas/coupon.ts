import { z } from "zod";

// discountValue: seção 5.10 — "fixed" é centavos; "percentage" é pontos-base
// (1500 = 15,00%). O form de admin coleta o percentual em texto legível e
// converte para pontos-base só no submit (ver coupon-form.tsx).
export const couponSchema = z.object({
	code: z
		.string()
		.min(3, "Informe um código com pelo menos 3 caracteres.")
		.regex(/^[A-Z0-9-]+$/, "Use apenas letras maiúsculas, números e hífen."),
	discountType: z.enum(["percentage", "fixed"]),
	discountValue: z.number().int().min(1, "Informe um valor de desconto."),
	usageLimit: z.number().int().min(1).nullable(),
	maxUsesPerUser: z.number().int().min(1).nullable(),
	active: z.boolean(),
	validFrom: z.string().nullable(),
	validUntil: z.string().nullable(),
});
export type CouponInput = z.infer<typeof couponSchema>;

export const updateCouponSchema = couponSchema.extend({
	id: z.string().min(1),
});
export type UpdateCouponInput = z.infer<typeof updateCouponSchema>;

export const deleteCouponSchema = z.object({ id: z.string().min(1) });
