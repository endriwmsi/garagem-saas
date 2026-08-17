import {
	boolean,
	integer,
	jsonb,
	pgEnum,
	pgTable,
	text,
	timestamp,
	uniqueIndex,
} from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";
import { user } from "./auth";
import { plan } from "./planos";

// Flat de propósito (não recursivo) — só as opções simples que o form
// builder precisa (ex.: lista de escolhas de um `select`).
type FormFieldOptionValue = string | number | boolean | null;

// Posição do campo de assinatura sobre o template PDF (seção 5.6-bis) — em
// percentuais da página (0-1), não pixels: independe da escala em que o
// preview foi renderizado no editor e da resolução do documento gerado.
type SignatureFieldPosition = {
	page: number;
	xPct: number;
	yPct: number;
	widthPct: number;
	heightPct: number;
};

// Posição opcional de um form_field do serviço sobre o template — o seat
// escolhe quais campos (além da assinatura) entram no PDF final; os que não
// forem configurados aqui simplesmente não aparecem no documento.
type DocumentFieldPosition = SignatureFieldPosition & { formFieldId: string };

export const serviceCategoryEnum = pgEnum("service_category", [
	"servicos",
	"consultas",
]);

// Reduzido a pedido do usuário: só os tipos realmente usados no form builder.
export const formFieldTypeEnum = pgEnum("form_field_type", [
	"text",
	"currency",
	"phone",
	"cpf",
	"cnpj",
]);

export const formFieldWidthEnum = pgEnum("form_field_width", ["full", "half"]);

// Cadastro independente do catálogo — pode existir sem estar ligada a
// nenhum serviço (seção 5.3).
export const associacao = pgTable("associacao", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	nome: text().notNull(),
	cnpj: text().notNull().unique(),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

// Sem coluna de "tipo": todo serviço é form builder + capacidades (booleans
// abaixo). Uma capacidade nova no futuro é uma nova coluna boolean, não um
// novo valor de enum — ver seção 5.3.
export const services = pgTable("services", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	title: text().notNull(),
	slug: text().notNull().unique(),
	description: text(),
	basePriceInCents: integer().notNull().default(0),
	isActive: boolean().notNull().default(true),
	// true (default) = todo plano tem acesso, comportamento de sempre. false =
	// só os planos com linha em `servicePlan` conseguem solicitar/revender
	// este serviço — ver `service-plan-access.ts`.
	availableToAllPlans: boolean().notNull().default(true),
	category: serviceCategoryEnum().notNull().default("servicos"),
	// Nome de um ícone do conjunto curado em `service-icons.ts` — exibido no
	// catálogo (atalhos do dashboard, cards públicos). Nulo = usa o ícone
	// padrão da categoria.
	icon: text(),
	associacaoId: text().references(() => associacao.id),
	requiresDocument: boolean().notNull().default(false),
	allowsSuccessPayment: boolean().notNull().default(false),
	publicLinkEnabled: boolean().notNull().default(false),
	requiresSignature: boolean().notNull().default(false),
	// Exige selecionar uma ação (campanha) já existente para poder solicitar
	// o serviço — sem isso, o select de ação nem aparece em "Novo envio".
	requiresAcao: boolean().notNull().default(false),
	// Permite importar a lista de clientes via planilha em "Novo envio" — sem
	// isso, só cadastro manual, um por um.
	allowsPlanilhaUpload: boolean().notNull().default(false),
	coverImageUrl: text(),
	// Template PDF próprio do seat para assinatura (opcional — sem ele, o
	// fluxo de assinatura pública continua gerando o PDF sintético via jsPDF
	// em submit-signature.ts).
	signatureTemplateUrl: text(),
	signatureFieldPosition: jsonb().$type<SignatureFieldPosition | null>(),
	documentFieldPositions: jsonb().$type<DocumentFieldPosition[] | null>(),
	// PDF que o member precisa baixar, colher a assinatura física do cliente
	// e reenviar na hora da solicitação — diferente de `signatureTemplateUrl`
	// (fluxo de assinatura digital via link público). Presença deste campo é
	// o próprio gatilho do aviso em "Novo envio", sem boolean separado.
	documentTemplateUrl: text(),
	// Aviso opcional exibido pro member em "Novo envio", antes de montar a
	// lista de clientes — mesmo gate de confirmação do documentTemplateUrl.
	warningMessage: text(),
	order: integer().notNull().default(0),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

export const formField = pgTable("form_field", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	serviceId: text()
		.notNull()
		.references(() => services.id, { onDelete: "cascade" }),
	name: text().notNull(),
	label: text().notNull(),
	placeholder: text(),
	type: formFieldTypeEnum().notNull(),
	required: boolean().notNull().default(false),
	order: integer().notNull().default(0),
	width: formFieldWidthEnum().notNull().default("full"),
	options: jsonb().$type<Record<string, FormFieldOptionValue>>(),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

// Preço de revenda por member × serviço (seção 5.7) — schema entra na Fase 4
// (é sobre catálogo), a tela de definir preço fica para a Fase 6 (Rede),
// quando a rede de indicação existir de fato.
export const userServicePrice = pgTable("user_service_price", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	userId: text()
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	serviceId: text()
		.notNull()
		.references(() => services.id, { onDelete: "cascade" }),
	costPriceInCents: integer().notNull(),
	resalePriceInCents: integer().notNull(),
	isActive: boolean().notNull().default(true),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

// Só existe linha aqui quando `services.availableToAllPlans = false` — cada
// linha concede acesso de um plano a um serviço restrito. Ausência de linha
// pra um plano != serviço bloqueado pra todo mundo (isso é `isActive`).
export const servicePlan = pgTable(
	"service_plan",
	{
		id: text()
			.primaryKey()
			.$defaultFn(() => uuidv7()),
		serviceId: text()
			.notNull()
			.references(() => services.id, { onDelete: "cascade" }),
		planId: text()
			.notNull()
			.references(() => plan.id, { onDelete: "cascade" }),
		createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [
		uniqueIndex("service_plan_service_id_plan_id_idx").on(
			table.serviceId,
			table.planId,
		),
	],
);
