import {
	boolean,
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
	// Valor da hora trabalhada da oficina — base do cálculo automático de
	// preço de item de serviço cobrado por tempo (ver
	// `ordemServicoItemServico.minutosTrabalhados`), mesma disciplina de
	// "preço calculado nunca aceito do client" do resto do domínio.
	valorHoraCentavos: integer().notNull().default(0),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});
