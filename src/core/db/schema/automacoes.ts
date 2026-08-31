import { boolean, pgEnum, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";
import { estagioFunil } from "./crm";

export const automacaoTipoEnum = pgEnum("automacao_tipo", [
	"estagio",
	"aniversario",
]);

// Motor de gatilho simples (Fase 10): "estagio" dispara quando uma OS entra
// no `estagioId` configurado (`dispatch-estagio-automacao.ts`, chamado por
// `update-estagio.ts`); "aniversario" roda no cron diário
// (`check-aniversario-cliente.ts`) e não usa `estagioId`. `templateMensagem`
// suporta placeholders `{{cliente}}`, `{{veiculo}}`, `{{placa}}`,
// `{{descricaoAprovacao}}`, `{{valorTotal}}` (gatilho de estágio) ou só
// `{{cliente}}` (aniversário).
export const automacao = pgTable("automacao", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	tipo: automacaoTipoEnum().notNull(),
	estagioId: text().references(() => estagioFunil.id, {
		onDelete: "cascade",
	}),
	templateMensagem: text().notNull(),
	ativo: boolean().notNull().default(true),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});
