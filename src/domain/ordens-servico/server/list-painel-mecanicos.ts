import { createServerFn } from "@tanstack/react-start";
import { and, asc, eq, ne } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

/**
 * Alimenta o painel de mecânicos (kiosk, `/painel-mecanicos`) — um card por
 * mecânico com as OS não-terminais atribuídas a ele. "Terminal" aqui é o
 * mesmo critério de `pick-mecanico.ts`: o estágio de maior `ordem` do funil.
 */
export const listPainelMecanicos = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("ordens_servico:read")])
	.handler(async () => {
		const estagios = await db
			.select({
				id: schema.estagioFunil.id,
				nome: schema.estagioFunil.nome,
				cor: schema.estagioFunil.cor,
				ordem: schema.estagioFunil.ordem,
			})
			.from(schema.estagioFunil)
			.orderBy(asc(schema.estagioFunil.ordem));

		const estagioTerminal = estagios.at(-1);

		const mecanicos = await db
			.select({
				funcionarioId: schema.funcionario.id,
				nome: schema.user.name,
			})
			.from(schema.funcionario)
			.innerJoin(schema.user, eq(schema.user.id, schema.funcionario.userId))
			.innerJoin(schema.role, eq(schema.role.id, schema.user.roleId))
			.where(
				and(eq(schema.role.name, "Mecânico"), eq(schema.user.banned, false)),
			)
			.orderBy(asc(schema.user.name));

		const ordensAtivas = estagioTerminal
			? await db
					.select({
						id: schema.ordemServico.id,
						funcionarioId: schema.ordemServico.mecanicoResponsavelId,
						clienteNome: schema.cliente.nome,
						veiculoPlaca: schema.veiculo.placa,
						veiculoModelo: schema.veiculo.modelo,
						estagioId: schema.ordemServico.estagioId,
						estagioAlteradoEm: schema.ordemServico.estagioAlteradoEm,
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
					.where(ne(schema.ordemServico.estagioId, estagioTerminal.id))
					.orderBy(asc(schema.ordemServico.createdAt))
			: [];

		const estagiosPorId = new Map(estagios.map((e) => [e.id, e]));

		return {
			mecanicos: mecanicos.map((mecanico) => ({
				...mecanico,
				ordens: ordensAtivas
					.filter((os) => os.funcionarioId === mecanico.funcionarioId)
					.map((os) => {
						const estagioAtual = estagiosPorId.get(os.estagioId);
						const proximoEstagio = estagios.find(
							(e) => estagioAtual && e.ordem > estagioAtual.ordem,
						);
						return {
							id: os.id,
							clienteNome: os.clienteNome,
							veiculoPlaca: os.veiculoPlaca,
							veiculoModelo: os.veiculoModelo,
							estagioAtual,
							proximoEstagio: proximoEstagio ?? null,
							estagioAlteradoEm: os.estagioAlteradoEm,
						};
					}),
			})),
		};
	});
