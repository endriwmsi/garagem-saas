import { z } from "zod";

const serviceBaseSchema = z.object({
	title: z.string().min(2, "Informe o título do serviço."),
	// Opcional: se não digitar, o servidor gera a partir do título (slug
	// único, sem precisar preencher à mão).
	slug: z
		.string()
		.regex(/^[a-z0-9-]*$/, "Use apenas letras minúsculas, números e hífens.")
		.optional(),
	description: z.string().optional(),
	category: z.string().optional(),
	basePriceInCents: z.number().int().min(0),
	estimatedMinutes: z.number().int().min(0).optional(),
	isRecorrente: z.boolean(),
	intervaloDiasRecomendado: z.number().int().min(1).optional(),
});

function requireIntervaloWhenRecorrente<
	T extends z.infer<typeof serviceBaseSchema>,
>(data: T) {
	return !data.isRecorrente || data.intervaloDiasRecomendado != null;
}

const requireIntervaloOptions = {
	message: "Informe o intervalo em dias para um serviço recorrente.",
	path: ["intervaloDiasRecomendado"],
};

export const createServiceSchema = serviceBaseSchema.refine(
	requireIntervaloWhenRecorrente,
	requireIntervaloOptions,
);
export type CreateServiceInput = z.infer<typeof createServiceSchema>;

export const updateServiceSchema = serviceBaseSchema
	.extend({ id: z.string().min(1) })
	.refine(requireIntervaloWhenRecorrente, requireIntervaloOptions);
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;

export const deleteServiceSchema = z.object({ id: z.string().min(1) });

export const toggleServiceActiveSchema = z.object({
	id: z.string().min(1),
	isActive: z.boolean(),
});

export const reorderServicesSchema = z.object({
	order: z.array(z.object({ id: z.string(), order: z.number().int() })),
});
