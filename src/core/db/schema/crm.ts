import {
	boolean,
	integer,
	pgTable,
	text,
	timestamp,
} from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";

// Funil de estágios da OS — configurável pela oficina (nome/ordem/cor), não
// hardcoded. Semeado com 6 estágios padrão no wizard `/setup`
// (`seedDefaultEstagios`, `src/core/db/seed.ts`); a tela kanban (Fase 8) só
// lê/reordena essa tabela, não a recria.
export const estagioFunil = pgTable("estagio_funil", {
	id: text()
		.primaryKey()
		.$defaultFn(() => uuidv7()),
	nome: text().notNull(),
	ordem: integer().notNull().default(0),
	cor: text().notNull().default("#6b7280"),
	// Marca estágio(s) não-terminais de "quase pronto" — depois de parado
	// tempo suficiente nele (ver LIBERA_MECANICO_APOS_HORAS em
	// domain/ordens-servico/lib/pick-mecanico.ts), o mecânico responsável
	// volta a contar como disponível pra nova OS mesmo sem ter concluído
	// esta. O estágio terminal de verdade (maior `ordem`) já libera sozinho,
	// não precisa da flag.
	liberaMecanico: boolean().notNull().default(false),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});
