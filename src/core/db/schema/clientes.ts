import { date, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";

// Cliente final da oficina — nunca acessa a plataforma, todo contato é via
// WhatsApp (Fase 9/10 do plano de implementação). `dataNascimento` existe
// especificamente para a automação de "feliz aniversário" da Fase 10.
export const cliente = pgTable("cliente", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	nome: text().notNull(),
	email: text(),
	telefone: text(),
	documento: text(),
	dataNascimento: date({ mode: "date" }),

	street: text(),
	number: text(),
	complement: text(),
	neighborhood: text(),
	city: text(),
	uf: text(),
	cep: text(),

	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});
