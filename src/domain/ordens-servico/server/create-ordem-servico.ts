import { createServerFn } from "@tanstack/react-start";
import { asc, inArray } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { dbTransactional } from "#/core/db/transactional";
import { getInstanceSettingsRow } from "#/domain/dashboard/lib/get-instance-settings-row";
import { pickMecanicoDisponivel } from "../lib/pick-mecanico";
import { createOrdemServicoSchema } from "../schemas/ordem-servico";

/**
 * Transação real (`dbTransactional`, driver WebSocket — ver `core/db/
 * transactional.ts`): cria a OS, os itens de serviço/peça e baixa o estoque
 * na mesma operação atômica. Preço de peça nunca vem do client — sempre
 * relido de `peca.precoVendaCentavos` aqui dentro, "travado" nesse valor pro
 * item da OS (não recalcula se a margem da peça mudar depois).
 */
export const createOrdemServico = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("ordens_servico:create")])
	.validator(createOrdemServicoSchema)
	.handler(async ({ data }) => {
		const [estagioInicial] = await db
			.select({ id: schema.estagioFunil.id })
			.from(schema.estagioFunil)
			.orderBy(asc(schema.estagioFunil.ordem))
			.limit(1);

		if (!estagioInicial) {
			throw new Error(
				"Nenhum estágio de funil configurado — contate um administrador.",
			);
		}

		const servicoIds = data.itensServico.map((item) => item.servicoId);
		const pecaIds = data.itensPeca.map((item) => item.pecaId);
		const cobradoPorTempo = data.itensServico.some(
			(item) => item.minutosTrabalhados,
		);

		const [servicosCatalogo, pecasCatalogo, instanceSettings] =
			await Promise.all([
				servicoIds.length > 0
					? db
							.select()
							.from(schema.services)
							.where(inArray(schema.services.id, servicoIds))
					: Promise.resolve([]),
				pecaIds.length > 0
					? db
							.select()
							.from(schema.peca)
							.where(inArray(schema.peca.id, pecaIds))
					: Promise.resolve([]),
				cobradoPorTempo ? getInstanceSettingsRow() : Promise.resolve(null),
			]);

		const servicosById = new Map(servicosCatalogo.map((s) => [s.id, s]));
		const pecasById = new Map(pecasCatalogo.map((p) => [p.id, p]));
		const valorHoraCentavos = instanceSettings?.valorHoraCentavos ?? 0;

		const itensServicoResolvidos = data.itensServico.map((item) => {
			const servico = servicosById.get(item.servicoId);
			if (!servico) throw new Error("Serviço não encontrado no catálogo.");
			const precoCentavos = item.minutosTrabalhados
				? Math.round((item.minutosTrabalhados / 60) * valorHoraCentavos)
				: (item.precoCentavos ?? servico.basePriceInCents);
			return {
				servicoId: servico.id,
				descricao: servico.title,
				precoCentavos,
				minutosTrabalhados: item.minutosTrabalhados ?? null,
			};
		});

		const itensPecaResolvidos = data.itensPeca.map((item) => {
			const peca = pecasById.get(item.pecaId);
			if (!peca) throw new Error("Peça não encontrada no catálogo.");
			return {
				pecaId: peca.id,
				descricao: peca.nome,
				quantidade: item.quantidade,
				precoUnitarioCentavos: peca.precoVendaCentavos,
			};
		});

		const valorTotalCentavos =
			itensServicoResolvidos.reduce(
				(sum, item) => sum + item.precoCentavos,
				0,
			) +
			itensPecaResolvidos.reduce(
				(sum, item) => sum + item.precoUnitarioCentavos * item.quantidade,
				0,
			);

		return dbTransactional.transaction(async (tx) => {
			const mecanicoResponsavelId =
				data.mecanicoResponsavelId || (await pickMecanicoDisponivel(tx));

			const [ordemServico] = await tx
				.insert(schema.ordemServico)
				.values({
					clienteId: data.clienteId,
					veiculoId: data.veiculoId,
					mecanicoResponsavelId,
					estagioId: estagioInicial.id,
					diagnostico: data.diagnostico || null,
					descricaoAprovacao: data.descricaoAprovacao || null,
					prazoEstimado: data.prazoEstimado
						? new Date(data.prazoEstimado)
						: null,
					valorTotalCentavos,
				})
				.returning();

			if (itensServicoResolvidos.length > 0) {
				await tx.insert(schema.ordemServicoItemServico).values(
					itensServicoResolvidos.map((item) => ({
						ordemServicoId: ordemServico.id,
						...item,
					})),
				);
			}

			if (itensPecaResolvidos.length > 0) {
				await tx.insert(schema.ordemServicoItemPeca).values(
					itensPecaResolvidos.map((item) => ({
						ordemServicoId: ordemServico.id,
						...item,
					})),
				);

				// Baixa automática de estoque — mesma transação, nunca uma OS
				// criada sem a baixa correspondente.
				await tx.insert(schema.movimentacaoEstoque).values(
					itensPecaResolvidos.map((item) => ({
						pecaId: item.pecaId,
						tipo: "saida" as const,
						quantidade: item.quantidade,
						motivo: `OS ${ordemServico.id}`,
					})),
				);
			}

			await tx.insert(schema.ordemServicoEvento).values({
				ordemServicoId: ordemServico.id,
				tipo: "criada",
				descricao: "Ordem de serviço criada.",
			});

			return ordemServico;
		});
	});
