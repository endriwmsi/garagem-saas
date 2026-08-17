import {
	boolean,
	integer,
	pgTable,
	text,
	timestamp,
} from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";
import { user } from "./auth";

// Área de aprendizado — vídeos do YouTube (link direto, sem upload) usados
// pelo canal oficial pra instruir uso da plataforma. Visível pra member e
// seat (rota compartilhada `/aulas`); CRUD só via `aulas:manage` (seat).
export const videoAula = pgTable("video_aula", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	title: text().notNull(),
	youtubeUrl: text().notNull(),
	description: text(),
	order: integer().notNull().default(0),
	active: boolean().notNull().default(true),
	// true = só aparece pra seat na tela `/aulas` (member nunca vê, mesmo com
	// `active: true`). Toggle "Somente para administradores" no form admin.
	seatOnly: boolean().notNull().default(false),
	createdById: text()
		.notNull()
		.references(() => user.id),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});
