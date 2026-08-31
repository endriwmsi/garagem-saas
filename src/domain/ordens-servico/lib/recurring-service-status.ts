import { and, desc, eq, isNotNull } from "drizzle-orm";
import { db, schema } from "#/core/db";

export type RecurringServiceStatus = {
	servicoId: string;
	servicoTitle: string;
	intervaloDiasRecomendado: number;
	veiculoId: string;
	ultimaExecucaoOrdemServicoId: string;
	ultimaExecucaoData: Date;
	ultimaExecucaoMecanicoResponsavelId: string | null;
	diasDesdeUltimaExecucao: number;
	vencido: boolean;
};

const MS_PER_DAY = 1000 * 60 * 60 * 24;

// Pra cada (veiculoId, servicoId) recorrente, pega só a execução mais
// recente — veículo que nunca teve o serviço não entra no resultado, já que
// "vencido" pressupõe execução anterior pra comparar.
export async function listRecurringServiceStatuses(filters?: {
	veiculoId?: string;
	apenasVencidos?: boolean;
}): Promise<RecurringServiceStatus[]> {
	const rows = await db
		.selectDistinctOn(
			[schema.ordemServico.veiculoId, schema.ordemServicoItemServico.servicoId],
			{
				servicoId: schema.ordemServicoItemServico.servicoId,
				servicoTitle: schema.services.title,
				intervaloDiasRecomendado: schema.services.intervaloDiasRecomendado,
				veiculoId: schema.ordemServico.veiculoId,
				ultimaExecucaoOrdemServicoId: schema.ordemServico.id,
				ultimaExecucaoData: schema.ordemServico.createdAt,
				ultimaExecucaoMecanicoResponsavelId:
					schema.ordemServico.mecanicoResponsavelId,
			},
		)
		.from(schema.ordemServicoItemServico)
		.innerJoin(
			schema.ordemServico,
			eq(schema.ordemServicoItemServico.ordemServicoId, schema.ordemServico.id),
		)
		.innerJoin(
			schema.services,
			eq(schema.ordemServicoItemServico.servicoId, schema.services.id),
		)
		.where(
			and(
				eq(schema.services.isRecorrente, true),
				isNotNull(schema.services.intervaloDiasRecomendado),
				filters?.veiculoId
					? eq(schema.ordemServico.veiculoId, filters.veiculoId)
					: undefined,
			),
		)
		.orderBy(
			schema.ordemServico.veiculoId,
			schema.ordemServicoItemServico.servicoId,
			desc(schema.ordemServico.createdAt),
		);

	const now = Date.now();

	const statuses = rows.map((row): RecurringServiceStatus => {
		// intervaloDiasRecomendado nunca é null aqui — filtrado no WHERE acima.
		const intervaloDiasRecomendado = row.intervaloDiasRecomendado as number;
		const diasDesdeUltimaExecucao = Math.floor(
			(now - row.ultimaExecucaoData.getTime()) / MS_PER_DAY,
		);

		return {
			servicoId: row.servicoId as string,
			servicoTitle: row.servicoTitle,
			intervaloDiasRecomendado,
			veiculoId: row.veiculoId,
			ultimaExecucaoOrdemServicoId: row.ultimaExecucaoOrdemServicoId,
			ultimaExecucaoData: row.ultimaExecucaoData,
			ultimaExecucaoMecanicoResponsavelId:
				row.ultimaExecucaoMecanicoResponsavelId,
			diasDesdeUltimaExecucao,
			vencido: diasDesdeUltimaExecucao >= intervaloDiasRecomendado,
		};
	});

	return filters?.apenasVencidos
		? statuses.filter((status) => status.vencido)
		: statuses;
}
