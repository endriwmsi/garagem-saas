import { z } from "zod";

export const requestWithdrawalSchema = z.object({
	amountInCents: z.number().int().min(1, "Informe um valor de saque."),
});
export type RequestWithdrawalInput = z.infer<typeof requestWithdrawalSchema>;

export const withdrawalActionSchema = z.object({ id: z.string().min(1) });

export const rejectWithdrawalSchema = z.object({
	id: z.string().min(1),
	notes: z.string().optional(),
});
