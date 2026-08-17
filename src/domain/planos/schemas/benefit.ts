import { z } from "zod";

export const benefitSchema = z.object({
	label: z.string().min(2, "Informe o nome do benefício."),
	displayOrder: z.number().int().min(0),
});
export type BenefitInput = z.infer<typeof benefitSchema>;

export const updateBenefitSchema = benefitSchema.extend({
	id: z.string().min(1),
});
export const deleteBenefitSchema = z.object({ id: z.string().min(1) });

export const reorderBenefitsSchema = z.object({
	order: z.array(z.object({ id: z.string(), displayOrder: z.number().int() })),
});
