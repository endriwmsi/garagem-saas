import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { requireEnv } from "#/shared/lib/env";
import * as schema from "./schema";

// Driver WebSocket da Neon, com db.transaction() completo — reservado para os
// poucos fluxos que precisam de transação interativa multi-passo (promoção de
// comissão nível a nível, reserva atômica de seat). O driver HTTP não sustenta
// isso. O runtime do Worker já tem WebSocket nativo, sem precisar de polyfill
// `ws`. Ver 9.1 e a Fase 6 do roteiro.
const pool = new Pool({ connectionString: requireEnv("DATABASE_URL") });

export const dbTransactional = drizzle(pool, { schema, casing: "snake_case" });

export type Transaction = Parameters<
	Parameters<typeof dbTransactional.transaction>[0]
>[0];
