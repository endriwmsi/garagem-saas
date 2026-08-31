import {
	boolean,
	integer,
	pgTable,
	text,
	timestamp,
} from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";

// Catálogo de serviço da oficina — simples de propósito (nome, categoria
// livre, preço, tempo estimado). Sem form builder dinâmico, sem gate por
// plano/associação — isso era específico do domínio de recuperação de
// crédito (ver decisão na Fase 2 do plano de implementação).
export const services = pgTable("services", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	title: text().notNull(),
	slug: text().notNull().unique(),
	description: text(),
	// Texto livre (ex.: "Troca de óleo", "Revisão", "Elétrica") — a oficina
	// decide as próprias categorias, sem enum fixo pra manter.
	category: text(),
	basePriceInCents: integer().notNull().default(0),
	estimatedMinutes: integer(),
	// `intervaloDiasRecomendado` só tem efeito quando `isRecorrente = true`
	// (obrigatoriedade validada no Zod, não em CHECK de banco — mesmo padrão
	// do `estagioId` opcional em `automacao`). Alimenta o alerta de
	// manutenção recorrente (domain/crons/check-manutencao-recorrente.ts).
	isRecorrente: boolean().notNull().default(false),
	intervaloDiasRecomendado: integer(),
	isActive: boolean().notNull().default(true),
	order: integer().notNull().default(0),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});
