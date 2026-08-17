import { z } from "zod";

export const updateTrialDurationSchema = z.object({
	trialDurationDays: z
		.number()
		.int()
		.min(1, "O trial precisa durar pelo menos 1 dia.")
		.max(90, "O trial não pode passar de 90 dias."),
});
export type UpdateTrialDurationInput = z.infer<
	typeof updateTrialDurationSchema
>;
