import { boolean, pgEnum, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";
import { user } from "./auth";

// Movida de `rede.ts` (domínio antigo) na migração pro domínio de oficina —
// só a tabela em si sobreviveu, o resto de `rede.ts` (comissão/saldo/saque)
// não tinha equivalente e foi removido. `"manutencao_recorrente"` é o
// primeiro tipo alimentado de fato (domain/crons/check-manutencao-recorrente.ts
// grava aqui pro mecânico responsável) — a automação de WhatsApp continua
// gravando só na timeline da OS, não nesta tabela.
export const notificationTypeEnum = pgEnum("notification_type", [
	"sistema",
	"manutencao_recorrente",
]);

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
