import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";
import { user } from "./auth";

// Um registro por (usuário, device/browser) — reassinado via upsert-por-endpoint
// se o mesmo device trocar de conta. Cai junto com a conta (onDelete cascade),
// diferente de comission/notification que são histórico.
export const pushSubscription = pgTable("push_subscription", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	userId: text()
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	endpoint: text().notNull().unique(),
	p256dh: text().notNull(),
	auth: text().notNull(),
	userAgent: text(),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
