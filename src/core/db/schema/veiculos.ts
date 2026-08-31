import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";
import { cliente } from "./clientes";

export const veiculo = pgTable("veiculo", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	clienteId: text()
		.notNull()
		.references(() => cliente.id, { onDelete: "cascade" }),
	placa: text().notNull(),
	modelo: text().notNull(),
	marca: text(),
	ano: integer(),
	km: integer(),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});
