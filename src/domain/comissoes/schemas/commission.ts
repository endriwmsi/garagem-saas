import { z } from "zod";

// Estado da tabela de comissões vive na URL (seção 2), mesmo padrão de
// listEnviosSearchSchema.
export const listCommissionsSearchSchema = z.object({
	search: z.string().catch(""),
	status: z
		.enum(["all", "pending", "available", "paid", "cancelled", "expired"])
		.catch("all"),
	page: z.number().int().min(1).catch(1),
	pageSize: z.number().int().min(1).max(100).catch(20),
});
export type ListCommissionsSearch = z.infer<typeof listCommissionsSearchSchema>;

export const commissionStatusValues = [
	"pending",
	"available",
	"paid",
	"expired",
	"cancelled",
] as const;

export const setCommissionStatusSchema = z.object({
	id: z.string().min(1),
	status: z.enum(commissionStatusValues),
});
