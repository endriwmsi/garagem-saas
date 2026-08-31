import { createServerFn } from "@tanstack/react-start";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { listOrdensServicoSearchSchema } from "../schemas/ordem-servico";

export const listOrdensServico = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("ordens_servico:read")])
	.validator(listOrdensServicoSearchSchema)
	.handler(async ({ data }) => {
		const term = data.search.trim();

		const tagsSubquery = db
			.select({
				ordemServicoId: schema.ordemServicoItemServico.ordemServicoId,
				tags: sql<
					string[]
				>`coalesce(array_agg(distinct ${schema.ordemServicoItemServico.descricao}), '{}')`.as(
					"tags",
				),
			})
			.from(schema.ordemServicoItemServico)
			.groupBy(schema.ordemServicoItemServico.ordemServicoId)
			.as("tags_subquery");

		return db
			.select({
				id: schema.ordemServico.id,
				clienteNome: schema.cliente.nome,
				veiculoPlaca: schema.veiculo.placa,
				veiculoModelo: schema.veiculo.modelo,
				estagioId: schema.ordemServico.estagioId,
				estagioNome: schema.estagioFunil.nome,
				estagioCor: schema.estagioFunil.cor,
				valorTotalCentavos: schema.ordemServico.valorTotalCentavos,
				createdAt: schema.ordemServico.createdAt,
				tags: sql<string[]>`coalesce(${tagsSubquery.tags}, '{}')`,
				mecanicoNome: schema.user.name,
			})
			.from(schema.ordemServico)
			.innerJoin(
				schema.cliente,
				eq(schema.ordemServico.clienteId, schema.cliente.id),
			)
			.innerJoin(
				schema.veiculo,
				eq(schema.ordemServico.veiculoId, schema.veiculo.id),
			)
			.innerJoin(
				schema.estagioFunil,
				eq(schema.ordemServico.estagioId, schema.estagioFunil.id),
			)
			.leftJoin(
				tagsSubquery,
				eq(tagsSubquery.ordemServicoId, schema.ordemServico.id),
			)
			.leftJoin(
				schema.funcionario,
				eq(schema.funcionario.id, schema.ordemServico.mecanicoResponsavelId),
			)
			.leftJoin(schema.user, eq(schema.user.id, schema.funcionario.userId))
			.where(
				and(
					term
						? or(
								ilike(schema.cliente.nome, `%${term}%`),
								ilike(schema.veiculo.placa, `%${term}%`),
							)
						: undefined,
					data.veiculoId
						? eq(schema.ordemServico.veiculoId, data.veiculoId)
						: undefined,
				),
			)
			.orderBy(desc(schema.ordemServico.createdAt));
	});
