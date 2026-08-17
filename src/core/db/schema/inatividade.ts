import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";
import { user } from "./auth";

// Idempotência dos avisos de inatividade por marco (seção 5.9) — o cron
// `check-user-inactivity` só envia um aviso por `thresholdDays` por ciclo;
// um novo login apaga as linhas do ciclo encerrado.
export const inactivityNotice = pgTable("inactivity_notice", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	userId: text()
		.notNull()
		.references(() => user.id),
	thresholdDays: integer().notNull(),
	sentAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
