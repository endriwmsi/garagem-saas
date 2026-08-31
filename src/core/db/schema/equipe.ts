import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";
import { user } from "./auth";

// 1:1 com `user` (accountType = "seat") — extensão de dados de emprego que
// não faz sentido morar direto na tabela de auth. Criado junto com a conta
// em `accept-invitation.ts`; RH preenche salário/valor-hora depois.
// Contador de serviços executados NÃO é coluna aqui — é agregado por query
// sobre `ordem_servico.mecanicoResponsavelId` a partir da Fase 7.
export const funcionario = pgTable("funcionario", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	userId: text()
		.notNull()
		.unique()
		.references(() => user.id, { onDelete: "cascade" }),
	salarioFixoCentavos: integer(),
	valorHoraCentavos: integer(),
	// Hash do PIN numérico curto usado no painel de mecânicos (kiosk) pra
	// confirmar quem está avançando a própria OS — não é senha de conta,
	// só identificação no computador compartilhado. Nulo até ser definido
	// por Owner/RH (`domain/equipe/server/update-pin.ts`).
	pinHash: text(),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});
