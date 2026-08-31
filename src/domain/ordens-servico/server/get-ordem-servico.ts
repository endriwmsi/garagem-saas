import { createServerFn } from "@tanstack/react-start";
import { asc, desc, eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const getOrdemServico = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("ordens_servico:read")])
	.validator((id: unknown) => (typeof id === "string" ? id : ""))
	.handler(async ({ data: id }) => {
		const [ordemServico] = await db
			.select({
				id: schema.ordemServico.id,
				clienteId: schema.ordemServico.clienteId,
				clienteNome: schema.cliente.nome,
				veiculoId: schema.ordemServico.veiculoId,
				veiculoPlaca: schema.veiculo.placa,
				veiculoModelo: schema.veiculo.modelo,
				mecanicoResponsavelId: schema.ordemServico.mecanicoResponsavelId,
				mecanicoNome: schema.user.name,
				estagioId: schema.ordemServico.estagioId,
				estagioNome: schema.estagioFunil.nome,
				estagioCor: schema.estagioFunil.cor,
				diagnostico: schema.ordemServico.diagnostico,
				descricaoAprovacao: schema.ordemServico.descricaoAprovacao,
				valorTotalCentavos: schema.ordemServico.valorTotalCentavos,
				prazoEstimado: schema.ordemServico.prazoEstimado,
				createdAt: schema.ordemServico.createdAt,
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
				schema.funcionario,
				eq(schema.ordemServico.mecanicoResponsavelId, schema.funcionario.id),
			)
			.leftJoin(schema.user, eq(schema.funcionario.userId, schema.user.id))
			.where(eq(schema.ordemServico.id, id))
			.limit(1);

		if (!ordemServico) {
			throw new Error("Ordem de serviço não encontrada.");
		}

		const [itensServico, itensPeca, eventos] = await Promise.all([
			db
				.select()
				.from(schema.ordemServicoItemServico)
				.where(eq(schema.ordemServicoItemServico.ordemServicoId, id)),
			db
				.select()
				.from(schema.ordemServicoItemPeca)
				.where(eq(schema.ordemServicoItemPeca.ordemServicoId, id)),
			db
				.select()
				.from(schema.ordemServicoEvento)
				.where(eq(schema.ordemServicoEvento.ordemServicoId, id))
				.orderBy(desc(schema.ordemServicoEvento.createdAt)),
		]);

		return { ordemServico, itensServico, itensPeca, eventos };
	});

export const listEstagios = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("ordens_servico:read")])
	.handler(async () => {
		return db
			.select()
			.from(schema.estagioFunil)
			.orderBy(asc(schema.estagioFunil.ordem));
	});
