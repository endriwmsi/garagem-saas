import {
	boolean,
	integer,
	pgEnum,
	pgTable,
	text,
	timestamp,
} from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";

export const margemTipoEnum = pgEnum("margem_tipo", ["percentual", "fixo"]);

// `precoVendaCentavos` é sempre recalculado no servidor a partir de
// `precoCustoCentavos` + margem — nunca aceito direto do client (Fase 5 do
// plano de implementação: "preço de venda é sempre calculado, nunca digitado
// solto"). `margemValor` é basis points (1/100 de %, ex.: 2550 = 25,50%)
// quando `margemTipo = "percentual"`, ou centavos quando `"fixo"`.
export const peca = pgTable("peca", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	nome: text().notNull(),
	codigo: text(),
	categoria: text(),
	precoCustoCentavos: integer().notNull().default(0),
	margemTipo: margemTipoEnum().notNull().default("percentual"),
	margemValor: integer().notNull().default(0),
	precoVendaCentavos: integer().notNull().default(0),
	isActive: boolean().notNull().default(true),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

export const movimentacaoTipoEnum = pgEnum("movimentacao_tipo", [
	"entrada",
	"saida",
]);

// Sem coluna de saldo em `peca` — o saldo é sempre a soma das movimentações
// (entrada soma, saída subtrai), nunca um contador que possa dessincronizar.
export const movimentacaoEstoque = pgTable("movimentacao_estoque", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	pecaId: text()
		.notNull()
		.references(() => peca.id, { onDelete: "cascade" }),
	tipo: movimentacaoTipoEnum().notNull(),
	quantidade: integer().notNull(),
	motivo: text(),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
