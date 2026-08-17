import { z } from "zod";

export const planSchema = z.object({
	name: z.string().min(2, "Informe o nome do plano."),
	description: z.string().optional(),
	cycle: z.enum(["MONTHLY", "QUARTERLY", "SEMIANNUALLY", "ANNUALLY"]),
	priceInCents: z.number().int().min(1, "Informe um preço."),
	warningDays: z.array(z.number().int().min(1)),
	isActive: z.boolean(),
	displayOrder: z.number().int().min(0),
	benefitIds: z.array(z.string()),
	allowsReferralPricing: z.boolean(),
});
export type PlanInput = z.infer<typeof planSchema>;

export const updatePlanSchema = planSchema.extend({ id: z.string().min(1) });
export const deletePlanSchema = z.object({ id: z.string().min(1) });
