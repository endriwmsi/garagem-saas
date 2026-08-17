import {
	boolean,
	integer,
	pgEnum,
	pgTable,
	text,
	timestamp,
} from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";
import { user } from "./auth";
import { formField, services } from "./catalog";

export const serviceRequestStatusEnum = pgEnum("service_request_status", [
	"pending",
	"processing",
	"started",
	"completed",
	"cancelled",
	"rejected",
]);

export const paymentModeEnum = pgEnum("payment_mode", [
	"upfront",
	"on_success",
]);

export const paymentStatusEnum = pgEnum("payment_status", [
	"pending",
	"confirmed",
	"overdue",
	"refunded",
	"failed",
]);

export const customerStatusEnum = pgEnum("service_request_customer_status", [
	"aguardando",
	"em_analise",
	"aprovado",
	"reprovado",
	"baixas_iniciadas",
	"baixas_completas",
	"baixas_negadas",
	"entrar_em_contato",
]);

export const documentOriginEnum = pgEnum("document_origin", [
	"partner",
	"end_client",
	"system",
]);

// Status de baixa por órgão de proteção ao crédito (seção 5.5) — a UI de
// gestão de campanhas só chega na Fase 7, mas a tabela precisa existir já
// aqui porque `service_request.acaoId` referencia ela.
export const orgaoStatusEnum = pgEnum("orgao_status", [
	"aguardando_baixas",
	"baixas_iniciadas",
	"baixas_completas",
]);

export const acao = pgTable("acao", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	nome: text().notNull(),
	dataInicio: timestamp({ withTimezone: true }),
	dataFim: timestamp({ withTimezone: true }),
	statusSpc: orgaoStatusEnum().notNull().default("aguardando_baixas"),
	statusBoaVista: orgaoStatusEnum().notNull().default("aguardando_baixas"),
	statusSerasa: orgaoStatusEnum().notNull().default("aguardando_baixas"),
	statusCenprotNacional: orgaoStatusEnum()
		.notNull()
		.default("aguardando_baixas"),
	statusCenprotSp: orgaoStatusEnum().notNull().default("aguardando_baixas"),
	visivel: boolean().notNull().default(true),
	permiteEnvios: boolean().notNull().default(true),
	responsavel: text(),
	custoProcesso: integer(),
	createdById: text()
		.notNull()
		.references(() => user.id),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

export const discountTypeEnum = pgEnum("discount_type", [
	"percentage",
	"fixed",
]);

export const coupon = pgTable("coupon", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	code: text().notNull().unique(),
	discountType: discountTypeEnum().notNull(),
	// fixed: centavos; percentage: pontos-base (1500 = 15,00%) — seção 5.10.
	discountValue: integer().notNull(),
	usageLimit: integer(),
	usageCount: integer().notNull().default(0),
	maxUsesPerUser: integer(),
	active: boolean().notNull().default(true),
	validFrom: timestamp({ withTimezone: true }),
	validUntil: timestamp({ withTimezone: true }),
	createdBy: text()
		.notNull()
		.references(() => user.id),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

export const pixChargeStatusEnum = pgEnum("pix_charge_status", [
	"pending",
	"confirmed",
	"expired",
	"refunded",
]);

// Uma cobrança PIX (Woovi) pode cobrir 1..N `service_request` de uma vez —
// "pagar selecionadas" gera uma única cobrança pra várias solicitações; o
// botão de pagamento avulso na tela de detalhe é só o caso N=1. Ver
// `service_request.pixChargeId`.
export const pixCharge = pgTable("pix_charge", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	userId: text()
		.notNull()
		.references(() => user.id),
	totalAmountInCents: integer().notNull(),
	// Mandamos `id` (acima) como `correlationID`/`externalReference` do
	// gateway — não precisa de uma segunda coluna redundante pra isso, mas o
	// `brCode` (copia-e-cola) e o `status` batido pelo webhook precisam ser
	// persistidos.
	brCode: text(),
	status: pixChargeStatusEnum().notNull().default("pending"),
	// Qual gateway processou esta cobrança (`payment_gateway_provider`) — só
	// auditoria/depuração, não é usado pra rotear o webhook de volta (isso é
	// resolvido pelo gateway ativo no momento em que o webhook chega).
	provider: text(),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	confirmedAt: timestamp({ withTimezone: true }),
});

export const serviceRequest = pgTable("service_request", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	userId: text()
		.notNull()
		.references(() => user.id),
	serviceId: text()
		.notNull()
		.references(() => services.id),
	acaoId: text().references(() => acao.id),
	quantity: integer().notNull(),
	totalPriceInCents: integer().notNull(),
	status: serviceRequestStatusEnum().notNull().default("pending"),
	notes: text(),
	processedAt: timestamp({ withTimezone: true }),
	processedById: text().references(() => user.id),
	paid: boolean().notNull().default(false),
	paidAt: timestamp({ withTimezone: true }),
	paymentMode: paymentModeEnum().notNull().default("upfront"),
	paymentStatus: paymentStatusEnum().notNull().default("pending"),
	pixChargeId: text().references(() => pixCharge.id),
	couponCode: text(),
	discountAmountInCents: integer().notNull().default(0),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

export const couponUsage = pgTable("coupon_usage", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	couponId: text()
		.notNull()
		.references(() => coupon.id),
	userId: text()
		.notNull()
		.references(() => user.id),
	serviceRequestId: text()
		.notNull()
		.references(() => serviceRequest.id),
	discountAmountInCents: integer().notNull(),
	usedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

// 1 linha por cliente do envio — documento indexado (seção 5.4), é por onde
// a consulta pública busca sem expor mais nada do cliente.
export const serviceRequestCustomer = pgTable("service_request_customer", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	serviceRequestId: text()
		.notNull()
		.references(() => serviceRequest.id, { onDelete: "cascade" }),
	// Best-effort: só preenchido quando o serviço tem campo `text` (nome) e/ou
	// `cpf`/`cnpj` (documento) — muitos serviços não precisam dessa
	// identidade, a fonte de verdade real é `service_request_field_value`.
	nome: text(),
	documento: text(),
	status: customerStatusEnum().notNull().default("aguardando"),
	observacao: text(),
	processedAt: timestamp({ withTimezone: true }),
	processedById: text().references(() => user.id),
	extracted: boolean().notNull().default(false),
	extractedAt: timestamp({ withTimezone: true }),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

export const serviceRequestFieldValue = pgTable("service_request_field_value", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	customerId: text()
		.notNull()
		.references(() => serviceRequestCustomer.id, { onDelete: "cascade" }),
	formFieldId: text()
		.notNull()
		.references(() => formField.id),
	value: text(),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const serviceRequestDocument = pgTable("service_request_document", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	serviceRequestId: text()
		.notNull()
		.references(() => serviceRequest.id, { onDelete: "cascade" }),
	customerId: text().references(() => serviceRequestCustomer.id),
	url: text().notNull(),
	name: text().notNull(),
	mimeType: text().notNull(),
	size: integer().notNull(),
	uploadedById: text().references(() => user.id),
	origin: documentOriginEnum().notNull(),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const submissionStatusEnum = pgEnum("submission_status", [
	"aguardando_preenchimento",
	"preenchido",
	"documentos_enviados",
]);

// Nasce junto com service_request_customer quando o serviço tem
// publicLinkEnabled=true — adiantado para a Fase 5 para não deixar um
// cliente "meio-criado" sem link; a tela pública de preenchimento é a Fase 7.
export const publicSubmission = pgTable("public_submission", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	customerId: text()
		.notNull()
		.unique()
		.references(() => serviceRequestCustomer.id, { onDelete: "cascade" }),
	token: text().notNull().unique(),
	status: submissionStatusEnum().notNull().default("aguardando_preenchimento"),
	signatureUrl: text(),
	signedDocumentUrl: text(),
	signedAt: timestamp({ withTimezone: true }),
	retroactiveDate: timestamp({ withTimezone: true }),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});
