import { z } from "zod";

// Reduzido a pedido do usuário: só os tipos realmente usados no form builder.
export const formFieldTypeSchema = z.enum([
	"text",
	"currency",
	"phone",
	"cpf",
	"cnpj",
]);

export const formFieldWidthSchema = z.enum(["full", "half"]);

export const formFieldInputSchema = z
	.object({
		// Presente ao editar um campo já existente. Chamado `fieldId`, não `id`
		// — `useFieldArray` do React Hook Form reserva a chave `id` para sua
		// própria identidade de linha e a sobrescreveria silenciosamente.
		fieldId: z.string().optional(),
		name: z.string().min(1, "Informe a chave do campo."),
		label: z.string().min(1, "Informe o rótulo do campo."),
		placeholder: z.string().optional(),
		type: formFieldTypeSchema,
		required: z.boolean(),
		width: formFieldWidthSchema,
		// Flat de propósito (não recursivo) — combinar um tipo JSON recursivo com
		// o resolver do RHF explode a profundidade de instanciação do TS aqui.
		options: z
			.record(
				z.string(),
				z.union([z.string(), z.number(), z.boolean(), z.null()]),
			)
			.optional(),
	})
	// A regex só vale pra campo novo (sem fieldId) — `name` é a chave usada em
	// `service_request.data`, então apertar a regra pra campo já existente
	// bloquearia a edição de serviços com chave legada (ex: camelCase) sem
	// nenhum ganho, já que renomear quebraria o vínculo com dados já enviados.
	.superRefine((data, ctx) => {
		if (!data.fieldId && !/^[a-z0-9_]+$/.test(data.name)) {
			ctx.addIssue({
				code: "custom",
				path: ["name"],
				message: "Use apenas letras minúsculas, números e underscore.",
			});
		}
	});
export type FormFieldInput = z.infer<typeof formFieldInputSchema>;

const serviceBaseSchema = z.object({
	title: z.string().min(2, "Informe o título do serviço."),
	// Opcional: se o admin não digitar, o servidor gera a partir do título
	// (seção 5.3 — slug único, mas não precisa ser preenchido à mão).
	slug: z
		.string()
		.regex(/^[a-z0-9-]*$/, "Use apenas letras minúsculas, números e hífens.")
		.optional(),
	description: z.string().optional(),
	warningMessage: z.string().optional(),
	basePriceInCents: z.number().int().min(0),
	category: z.enum(["servicos", "consultas"]),
	icon: z.string().nullable().optional(),
	associacaoId: z.string().nullable().optional(),
	requiresDocument: z.boolean(),
	allowsSuccessPayment: z.boolean(),
	publicLinkEnabled: z.boolean(),
	requiresSignature: z.boolean(),
	requiresAcao: z.boolean(),
	allowsPlanilhaUpload: z.boolean(),
	// true = todo plano tem acesso (default). false = só os planos em
	// `planIds` conseguem solicitar/revender este serviço (seção nova de
	// "disponibilidade por plano").
	availableToAllPlans: z.boolean(),
	planIds: z.array(z.string()),
	fields: z.array(formFieldInputSchema),
});

// `requiresSignature` exige `publicLinkEnabled` (seção 5.3).
function withSignatureRule<
	T extends z.ZodType<{
		publicLinkEnabled: boolean;
		requiresSignature: boolean;
	}>,
>(schema: T) {
	return schema.refine(
		(data) => !data.requiresSignature || data.publicLinkEnabled,
		{
			message: "Assinatura obrigatória exige o link público habilitado.",
			path: ["requiresSignature"],
		},
	);
}

// `availableToAllPlans = false` exige pelo menos um plano selecionado — senão
// o serviço fica invisível pra todo mundo sem nenhum sinal disso na tela de
// edição (pra bloquear geral já existe o toggle `isActive`).
function withPlanAvailabilityRule<
	T extends z.ZodType<{ availableToAllPlans: boolean; planIds: string[] }>,
>(schema: T) {
	return schema.refine(
		(data) => data.availableToAllPlans || data.planIds.length > 0,
		{
			message:
				"Selecione ao menos um plano, ou marque como disponível para todos.",
			path: ["planIds"],
		},
	);
}

export const createServiceSchema = withPlanAvailabilityRule(
	withSignatureRule(serviceBaseSchema),
);
export type CreateServiceInput = z.infer<typeof createServiceSchema>;

export const updateServiceSchema = withPlanAvailabilityRule(
	withSignatureRule(serviceBaseSchema.extend({ id: z.string().min(1) })),
);
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;

export const deleteServiceSchema = z.object({ id: z.string().min(1) });

export const toggleServiceActiveSchema = z.object({
	id: z.string().min(1),
	isActive: z.boolean(),
});

export const reorderServicesSchema = z.object({
	order: z.array(z.object({ id: z.string(), order: z.number().int() })),
});

export const reorderFieldsSchema = z.object({
	order: z.array(z.object({ id: z.string(), order: z.number().int() })),
});

export const coverUploadUrlSchema = z.object({
	serviceId: z.string().min(1),
	contentType: z.enum(["image/png", "image/jpeg", "image/webp"]),
});

// Percentuais da página (0-1), não pixels — independe da escala de preview
// do editor e da resolução do PDF final (seção 5.6-bis).
export const signatureFieldPositionSchema = z.object({
	page: z.number().int().min(1),
	xPct: z.number().min(0).max(1),
	yPct: z.number().min(0).max(1),
	widthPct: z.number().min(0.01).max(1),
	heightPct: z.number().min(0.01).max(1),
});
export type SignatureFieldPosition = z.infer<
	typeof signatureFieldPositionSchema
>;

// Posição opcional de um form_field do serviço sobre o template — o seat
// escolhe quais campos (além da assinatura) entram no PDF final; os que não
// forem configurados aqui simplesmente não aparecem no documento gerado.
export const documentFieldPositionSchema = signatureFieldPositionSchema.extend({
	formFieldId: z.string().min(1),
});
export type DocumentFieldPosition = z.infer<typeof documentFieldPositionSchema>;

export const signatureTemplateUploadUrlSchema = z.object({
	serviceId: z.string().min(1),
});

export const setSignatureTemplateSchema = z.object({
	serviceId: z.string().min(1),
	signatureTemplateUrl: z.string().url(),
});

export const setDocumentPositionsSchema = z.object({
	serviceId: z.string().min(1),
	signaturePosition: signatureFieldPositionSchema,
	fieldPositions: z.array(documentFieldPositionSchema),
});

export const removeSignatureTemplateSchema = z.object({
	serviceId: z.string().min(1),
});

export const documentTemplateUploadUrlSchema = z.object({
	serviceId: z.string().min(1),
});

export const setDocumentTemplateSchema = z.object({
	serviceId: z.string().min(1),
	documentTemplateUrl: z.string().url(),
});

export const removeDocumentTemplateSchema = z.object({
	serviceId: z.string().min(1),
});
