import {
	boolean,
	date,
	integer,
	jsonb,
	pgTable,
	text,
	timestamp,
} from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";
import { user } from "./auth";

// role é linha de banco (editável em runtime por um seat), não role estática de código —
// ver decisão de RBAC na seção 5.2 da especificação.
export const role = pgTable("role", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	name: text().notNull(),
	description: text(),
	permissions: jsonb().$type<Record<string, string[]>>().notNull().default({}),
	isSystem: boolean().notNull().default(false),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

export const seatInvitation = pgTable("seat_invitation", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	email: text().notNull(),
	roleId: text()
		.notNull()
		.references(() => role.id),
	token: text().notNull().unique(),
	invitedById: text()
		.notNull()
		.references(() => user.id),
	expiresAt: timestamp({ withTimezone: true }).notNull(),
	acceptedAt: timestamp({ withTimezone: true }),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const licenseState = pgTable("license_state", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	lastValidatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	warningShownAt: timestamp({ withTimezone: true }),
	payload: jsonb().notNull(),
});

// Ciclo de cobrança do contrato (fora do JWT de licença) — singleton, 1
// linha. `cycleEndsAt` só é editado via acesso direto ao banco (nunca por
// rota/UI do app), pelo operador da instalação. `creationBlockedAt` é
// derivado: só o cron diário (`check-license-cycle.ts`) escreve nela,
// comparando a data de hoje com `cycleEndsAt` — editar só a data já basta,
// o cron reconcilia o bloqueio nos dois sentidos no próximo dia.
export const licenseCycle = pgTable("license_cycle", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	cycleEndsAt: date({ mode: "date" }),
	creationBlockedAt: timestamp({ withTimezone: true }),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

export const auditLog = pgTable("audit_log", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	userId: text().references(() => user.id),
	action: text().notNull(),
	resource: text().notNull(),
	resourceId: text(),
	metadata: jsonb(),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const instanceSettings = pgTable("instance_settings", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	companyName: text(),
	logoUrl: text(),
	primaryColor: text(),
	publicSignupEnabled: boolean().notNull().default(true),
	signupClosedMessage: text(),
	// Duração do trial (seção 5.8) aplicada a todo cadastro novo de member —
	// substitui a constante fixa que existia em `register-member.ts`, agora
	// configurável por um seat com `configuracoes:manage`.
	trialDurationDays: integer().notNull().default(7),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});
