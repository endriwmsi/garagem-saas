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

export const announcementTypeEnum = pgEnum("announcement_type", [
	"alert",
	"success",
	"class",
	"info",
	"new_service",
]);

export const announcement = pgTable("announcement", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	title: text().notNull(),
	description: text(),
	type: announcementTypeEnum().notNull().default("info"),
	active: boolean().notNull().default(true),
	premiumOnly: boolean().notNull().default(false),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

// "Tem changelog novo?" (seção 9.3) compara o publishedAt mais recente
// (cacheado no Workers KV, write-through) com user.lastSeenChangelogAt —
// ver core/cache/ e domain/changelog/server/get-changelog-status.ts.
export const changelog = pgTable("changelog", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	title: text().notNull(),
	slug: text().notNull().unique(),
	summary: text(),
	content: text().notNull(),
	published: boolean().notNull().default(false),
	publishedAt: timestamp({ withTimezone: true }),
	createdById: text()
		.notNull()
		.references(() => user.id),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

// Banners do carrossel do dashboard (member/seat) — seção "Anúncios". Seats
// com `conteudo:manage` fazem o CRUD normalmente, mas linhas com
// `isRequired: true` nunca aparecem em `listAdBanners` (ver
// get-ad-banners.ts) e create/update/delete sempre recusam mexer nelas — só
// existem pra garantir um banner padrão sempre visível, e só o desenvolvedor
// da plataforma (acesso direto ao banco) pode alterá-las ou removê-las.
export const adBanner = pgTable("ad_banner", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	desktopImageUrl: text().notNull(),
	mobileImageUrl: text().notNull(),
	alt: text().notNull(),
	href: text(),
	active: boolean().notNull().default(true),
	order: integer().notNull().default(0),
	isRequired: boolean().notNull().default(false),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

export const feedbackTypeEnum = pgEnum("feedback_type", [
	"SUGGESTION",
	"BUG",
	"PRAISE",
	"OTHER",
]);

// `userId` nullable — feedback público não exige sessão (seção 5.11).
export const feedback = pgTable("feedback", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	userId: text().references(() => user.id),
	type: feedbackTypeEnum().notNull(),
	content: text().notNull(),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});
