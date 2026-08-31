import { boolean, pgEnum, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";
import { role } from "./rbac";

// accountType não tem "tipo" fixo além destes dois — ver seção 4 da especificação
// (seats = equipe da empresa contratante, members = parceiros/revendedores).
export const accountTypeEnum = pgEnum("account_type", ["seat", "member"]);

export const user = pgTable("user", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	name: text().notNull(),
	email: text().notNull().unique(),
	emailVerified: boolean().notNull().default(false),
	image: text(),

	// Login alternativo por username (plugin `username` do Better Auth) — o
	// próprio Better Auth normaliza `username` (lowercase) e mantém
	// `displayUsername` com a grafia original digitada.
	username: text().unique(),
	displayUsername: text(),

	// Dados cadastrais (seção 5.1)
	phone: text(),
	cpf: text().unique(),
	cnpj: text().unique(),
	street: text(),
	number: text(),
	complement: text(),
	neighborhood: text(),
	city: text(),
	uf: text(),
	cep: text(),

	// Conta e RBAC
	accountType: accountTypeEnum().notNull().default("member"),
	roleId: text().references(() => role.id),
	isOwner: boolean().notNull().default(false),
	approved: boolean().notNull().default(false),

	// Moderação (seção 5.1 — banido/banReason/banExpires)
	banned: boolean().notNull().default(false),
	banReason: text(),
	banExpires: timestamp({ withTimezone: true }),

	lastLoginAt: timestamp({ withTimezone: true }),
	lastSeenChangelogAt: timestamp({ withTimezone: true }),

	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

export const session = pgTable("session", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	expiresAt: timestamp({ withTimezone: true }).notNull(),
	token: text().notNull().unique(),
	ipAddress: text(),
	userAgent: text(),
	userId: text()
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

export const account = pgTable("account", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	accountId: text().notNull(),
	providerId: text().notNull(),
	userId: text()
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	accessToken: text(),
	refreshToken: text(),
	idToken: text(),
	accessTokenExpiresAt: timestamp({ withTimezone: true }),
	refreshTokenExpiresAt: timestamp({ withTimezone: true }),
	scope: text(),
	password: text(),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

export const verification = pgTable("verification", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	identifier: text().notNull(),
	value: text().notNull(),
	expiresAt: timestamp({ withTimezone: true }).notNull(),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});
