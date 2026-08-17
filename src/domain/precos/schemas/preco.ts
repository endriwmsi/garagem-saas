import { z } from "zod";

// Reaproveitado tanto pra edição individual (userIds com 1 item) quanto em
// lote — quem chama (admin em qualquer usuário) decide a autorização, o
// schema só valida o shape.
export const setNetworkPricesSchema = z.object({
	userIds: z.array(z.string().min(1)).min(1),
	serviceId: z.string().min(1),
	resalePriceInCents: z.number().int().min(1, "Informe um valor de revenda."),
});
export type SetNetworkPricesInput = z.infer<typeof setNetworkPricesSchema>;

// Um member define o custo (o que cada indicado direto paga) individualmente
// por indicado — preço específico por pessoa, não mais um valor uniforme
// (seção 5.7 revisada). `userIds` também aceita lote (aplica o mesmo custo a
// vários indicados de uma vez), autorização (só indicados diretos) resolvida
// em `set-referral-cost-price.ts`.
export const setReferralCostSchema = z.object({
	userIds: z.array(z.string().min(1)).min(1),
	serviceId: z.string().min(1),
	costPriceInCents: z.number().int().min(1, "Informe um valor de custo."),
});
export type SetReferralCostInput = z.infer<typeof setReferralCostSchema>;

export const listNetworkPricesSchema = z.object({
	serviceId: z.string().min(1),
});
export type ListNetworkPricesInput = z.infer<typeof listNetworkPricesSchema>;
