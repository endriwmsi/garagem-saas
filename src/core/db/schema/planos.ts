import {
	boolean,
	integer,
	jsonb,
	pgEnum,
	pgTable,
	text,
	timestamp,
} from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";
import { user } from "./auth";
import { pixCharge } from "./envios";

export const planCycleEnum = pgEnum("plan_cycle", [
	"MONTHLY",
	"QUARTERLY",
	"SEMIANNUALLY",
	"ANNUALLY",
]);

export const subscriptionStatusEnum = pgEnum("subscription_status", [
	"trial",
	"pending",
	"active",
	"past_due",
	"canceled",
	"expired",
]);

export const plan = pgTable("plan", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	name: text().notNull(),
	description: text(),
	cycle: planCycleEnum().notNull(),
	priceInCents: integer().notNull(),
	currency: text().notNull().default("BRL"),
	// Dias de antecedência para avisar do vencimento (seção 5.8) — por plano,
	// não fixo no sistema. Ex.: [5, 3, 1].
	warningDays: jsonb().$type<number[]>().notNull().default([5, 3, 1]),
	isActive: boolean().notNull().default(true),
	// Plano institucional criado automaticamente no cadastro (ver
	// `getOrCreateDefaultPlan`) — nunca aparece em `listActivePlans`/`listPlans`,
	// só existe pra toda `subscription` ter um `planId` válido antes do member
	// escolher um plano pago de verdade.
	isDefault: boolean().notNull().default(false),
	displayOrder: integer().notNull().default(0),
	// Ids de `planBenefit` que este plano tem — o catálogo de benefícios é
	// compartilhado entre todos os planos (seção "comparação"); o que não
	// está aqui aparece com X no card, não é ausência de dado.
	benefitIds: jsonb().$type<string[]>().notNull().default([]),
	// Controla se um member neste plano pode configurar o preço de CUSTO dos
	// próprios indicados diretos em `/minha-rede` (`setReferralCostPrice`).
	// Sem isso, nenhuma linha de `user_service_price` chega a ser criada pra
	// esses indicados — o custo deles cai no fallback já existente em
	// `resolveEffectiveCostPriceInCents` (revenda do indicador ?? preço base).
	// Independente de `benefitIds` (que é só pro comparativo check/X visual).
	allowsReferralPricing: boolean().notNull().default(false),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

// Catálogo global de benefícios/features usado pra montar a comparação
// check/X entre os cards de plano — não é por plano, é compartilhado (cada
// plano só marca em `plan.benefitIds` quais desse catálogo ele tem).
export const planBenefit = pgTable("plan_benefit", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	label: text().notNull(),
	displayOrder: integer().notNull().default(0),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

// Uma assinatura por member (não um histórico de assinaturas) — o ciclo é
// renovado na mesma linha, `subscription_notice` fica ligada a ela.
export const subscription = pgTable("subscription", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	userId: text()
		.notNull()
		.unique()
		.references(() => user.id),
	planId: text()
		.notNull()
		.references(() => plan.id),
	// Plano desejado numa troca/assinatura em andamento (ver
	// `activate-subscription.ts`) — `planId`/`status` só mudam de fato quando
	// o webhook confirma o pagamento; até lá o acesso atual (trial ou plano
	// pago vigente) continua intacto, mesmo com uma cobrança pendente aberta.
	pendingPlanId: text().references(() => plan.id),
	status: subscriptionStatusEnum().notNull().default("trial"),
	startDate: timestamp({ withTimezone: true }).notNull().defaultNow(),
	endDate: timestamp({ withTimezone: true }),
	trialExpiresAt: timestamp({ withTimezone: true }),
	canceledAt: timestamp({ withTimezone: true }),
	currentPeriodStart: timestamp({ withTimezone: true }),
	currentPeriodEnd: timestamp({ withTimezone: true }),
	// Cobrança PIX avulsa (mesmo mecanismo dos envios) da assinatura —
	// renovação manual por ciclo, sem Pix Automático/recorrência (nenhum
	// gateway suportado hoje permite adiar a primeira cobrança pro próximo
	// ciclo; testado contra a Woovi e descartado). Ao vencer o período, o
	// member reativa pagando de novo o valor cheio. Webhook em
	// `api/webhooks/payments` confirma esta cobrança e ativa a assinatura.
	upfrontPixChargeId: text().references(() => pixCharge.id),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

// Idempotência dos avisos de vencimento (seção 5.8) — o cron
// `check-subscription-expiration` (Fase 9) só envia um aviso por
// `daysBeforeExpiration` por ciclo; uma renovação confirmada limpa estas
// linhas do período anterior.
export const subscriptionNotice = pgTable("subscription_notice", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	subscriptionId: text()
		.notNull()
		.references(() => subscription.id, { onDelete: "cascade" }),
	daysBeforeExpiration: integer().notNull(),
	sentAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
