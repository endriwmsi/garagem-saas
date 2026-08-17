import { z } from "zod";

export const createFeedbackSchema = z.object({
	type: z.enum(["SUGGESTION", "BUG", "PRAISE", "OTHER"]),
	content: z.string().min(5, "Escreva um pouco mais sobre seu feedback."),
});
export type CreateFeedbackInput = z.infer<typeof createFeedbackSchema>;
