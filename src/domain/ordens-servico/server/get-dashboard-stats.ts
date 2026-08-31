import { createServerFn } from "@tanstack/react-start";
import { and, eq, lt, ne, sql } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

/**
 * Contagens por estágio do funil (kanban) — estágios são configuráveis por
 * instalação (`estagio_funil`), então não dá pra hardcodar "pendente"/
 * "entregue". "Entregue" aqui é sempre o estágio de maior `ordem` (última
 * coluna do kanban); "atrasada" é qualquer OS fora dele com `prazoEstimado`
 * vencido.
 */
export const getOrdensServicoStats = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("ordens_servico:read")])
	.handler(async () => {
		const [ultimoEstagio] = await db
			.select({ id: schema.estagioFunil.id })
			.from(schema.estagioFunil)
			.orderBy(sql`${schema.estagioFunil.ordem} desc`)
			.limit(1);

		const porEstagio = await db
			.select({
				estagioId: schema.estagioFunil.id,
				nome: schema.estagioFunil.nome,
				cor: schema.estagioFunil.cor,
				ordem: schema.estagioFunil.ordem,
				total: sql<number>`count(${schema.ordemServico.id})`.mapWith(Number),
			})
			.from(schema.estagioFunil)
			.leftJoin(
				schema.ordemServico,
				eq(schema.ordemServico.estagioId, schema.estagioFunil.id),
			)
			.groupBy(schema.estagioFunil.id)
			.orderBy(schema.estagioFunil.ordem);

		const total = porEstagio.reduce((sum, estagio) => sum + estagio.total, 0);
		const entregues = ultimoEstagio
			? (porEstagio.find((e) => e.estagioId === ultimoEstagio.id)?.total ?? 0)
			: 0;

		const [{ atrasadas }] = ultimoEstagio
			? await db
					.select({ atrasadas: sql<number>`count(*)`.mapWith(Number) })
					.from(schema.ordemServico)
					.where(
						and(
							ne(schema.ordemServico.estagioId, ultimoEstagio.id),
							lt(schema.ordemServico.prazoEstimado, new Date()),
						),
					)
			: [{ atrasadas: 0 }];

		return {
			total,
			entregues,
			emAndamento: total - entregues,
			atrasadas,
			porEstagio,
		};
	});

/**
 * Faturamento — soma de `valorTotalCentavos` das OS. Gate separado
 * (`financeiro:read`) do gate de contagem de OS (`ordens_servico:read`):
 * um Mecânico vê quantas OS existem, mas não o faturamento.
 */
export const getFaturamentoStats = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("financeiro:read")])
	.handler(async () => {
		const [{ mes, total }] = await db
			.select({
				mes: sql<number>`coalesce(sum(case when ${schema.ordemServico.createdAt} >= date_trunc('month', current_date) then ${schema.ordemServico.valorTotalCentavos} else 0 end), 0)`.mapWith(
					Number,
				),
				total:
					sql<number>`coalesce(sum(${schema.ordemServico.valorTotalCentavos}), 0)`.mapWith(
						Number,
					),
			})
			.from(schema.ordemServico);

		const porMes = await db
			.select({
				mes: sql<string>`to_char(date_trunc('month', ${schema.ordemServico.createdAt}), 'YYYY-MM')`,
				valorCentavos:
					sql<number>`coalesce(sum(${schema.ordemServico.valorTotalCentavos}), 0)`.mapWith(
						Number,
					),
			})
			.from(schema.ordemServico)
			.where(
				sql`${schema.ordemServico.createdAt} >= date_trunc('month', current_date) - interval '5 months'`,
			)
			.groupBy(sql`date_trunc('month', ${schema.ordemServico.createdAt})`)
			.orderBy(sql`date_trunc('month', ${schema.ordemServico.createdAt})`);

		return {
			faturamentoMesCentavos: mes,
			faturamentoTotalCentavos: total,
			serieMensal: porMes,
		};
	});
