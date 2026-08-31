import { sql } from "drizzle-orm";
import { schema } from "#/core/db";

// Único ponto de cálculo do saldo — sempre a soma das movimentações (entrada
// soma, saída subtrai), nunca um contador redundante que possa dessincronizar.
export const saldoEstoqueExpr = sql<number>`coalesce(sum(case when ${schema.movimentacaoEstoque.tipo} = 'entrada' then ${schema.movimentacaoEstoque.quantidade} else -${schema.movimentacaoEstoque.quantidade} end), 0)`;
