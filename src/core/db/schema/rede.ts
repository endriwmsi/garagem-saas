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
import { serviceRequest } from "./envios";

export const commissionStatusEnum = pgEnum("commission_status", [
	"pending",
	"available",
	"paid",
	"expired",
	"cancelled",
]);

export const withdrawalStatusEnum = pgEnum("withdrawal_status", [
	"pending",
	"approved",
	"paid",
	"rejected",
]);

// Nasce sempre `pending` com `availableAt = createdAt + 7 dias` (carência,
// seção 5.7) — só entra num saque depois dessa data. O cron
// `promote-commissions` (Fase 9) promove pending -> available.
export const commission = pgTable("commission", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	userId: text()
		.notNull()
		.references(() => user.id),
	serviceRequestId: text()
		.notNull()
		.references(() => serviceRequest.id),
	payerUserId: text()
		.notNull()
		.references(() => user.id),
	amountInCents: integer().notNull(),
	status: commissionStatusEnum().notNull().default("pending"),
	description: text(),
	// Nível na cadeia de indicação (1 = direto) — texto por convenção da
	// seção 5.7, não afeta cálculo (é só rótulo).
	level: text().notNull(),
	availableAt: timestamp({ withTimezone: true }).notNull(),
	paidAt: timestamp({ withTimezone: true }),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

export const notificationTypeEnum = pgEnum("notification_type", [
	"withdrawal_request",
	"withdrawal_approved",
	"withdrawal_paid",
	"withdrawal_rejected",
	"commission_received",
	"subscription_expiring",
	"subscription_expired",
	"system",
	"new_acao",
	"acao_baixa_completa",
	"balance_available",
	"service_cost_changed",
	"acao_payment_pending",
	"commission_reversed",
]);

// Alimentada a partir da Fase 6 (saldo/saque disparam eventos) — a UI do
// sino de notificação (painel) fica para a Fase 10 (seção 5.11).
export const notification = pgTable("notification", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	userId: text()
		.notNull()
		.references(() => user.id),
	type: notificationTypeEnum().notNull(),
	title: text().notNull(),
	message: text().notNull(),
	link: text(),
	relatedId: text(),
	read: boolean().notNull().default(false),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	readAt: timestamp({ withTimezone: true }),
});

export const userBalance = pgTable("user_balance", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	userId: text()
		.notNull()
		.unique()
		.references(() => user.id),
	availableBalanceInCents: integer().notNull().default(0),
	pendingBalanceInCents: integer().notNull().default(0),
	totalWithdrawnInCents: integer().notNull().default(0),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

// Só pode ser criado até o limite de availableBalanceInCents — nunca sobre
// pendingBalanceInCents (seção 5.7).
export const withdrawal = pgTable("withdrawal", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	userId: text()
		.notNull()
		.references(() => user.id),
	amountInCents: integer().notNull(),
	status: withdrawalStatusEnum().notNull().default("pending"),
	requestedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	processedAt: timestamp({ withTimezone: true }),
	processedById: text().references(() => user.id),
	notes: text(),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});
