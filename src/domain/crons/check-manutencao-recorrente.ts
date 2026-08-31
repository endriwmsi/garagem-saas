import { and, desc, eq, gte, isNotNull } from "drizzle-orm";
import { db, schema } from "#/core/db";
import { listRecurringServiceStatuses } from "#/domain/ordens-servico/lib/recurring-service-status";

const COOLDOWN_DIAS = 7;

async function resolveMecanicoUserId(
	mecanicoResponsavelId: string | null,
	veiculoId: string,
): Promise<string | null> {
	const funcionarioId =
		mecanicoResponsavelId ?? (await fallbackMecanicoId(veiculoId));
	if (!funcionarioId) return null;

	const [funcionario] = await db
		.select({ userId: schema.funcionario.userId })
		.from(schema.funcionario)
		.where(eq(schema.funcionario.id, funcionarioId))
		.limit(1);

	return funcionario?.userId ?? null;
}

// Sem mecânico responsável na execução recorrente, cai pro mecânico da OS
// mais recente daquele veículo (qualquer serviço), pra ainda ter alguém pra
// avisar em vez de simplesmente não notificar ninguém.
async function fallbackMecanicoId(veiculoId: string): Promise<string | null> {
	const [ordem] = await db
		.select({
			mecanicoResponsavelId: schema.ordemServico.mecanicoResponsavelId,
		})
		.from(schema.ordemServico)
		.where(
			and(
				eq(schema.ordemServico.veiculoId, veiculoId),
				isNotNull(schema.ordemServico.mecanicoResponsavelId),
			),
		)
		.orderBy(desc(schema.ordemServico.createdAt))
		.limit(1);

	return ordem?.mecanicoResponsavelId ?? null;
}

async function jaNotificadoRecentemente(relatedId: string): Promise<boolean> {
	const cooldownDesde = new Date();
	cooldownDesde.setDate(cooldownDesde.getDate() - COOLDOWN_DIAS);

	const [existente] = await db
		.select({ id: schema.notification.id })
		.from(schema.notification)
		.where(
			and(
				eq(schema.notification.type, "manutencao_recorrente"),
				eq(schema.notification.relatedId, relatedId),
				gte(schema.notification.createdAt, cooldownDesde),
			),
		)
		.limit(1);

	return Boolean(existente);
}

/**
 * Cron diário — pra cada serviço marcado como recorrente no catálogo
 * (`services.isRecorrente`), verifica por veículo se já passou do
 * `intervaloDiasRecomendado` desde a última execução e notifica o mecânico
 * responsável (tabela `notification` interna, sino da UI). Cooldown de 7
 * dias evita reenviar todo dia enquanto ninguém trata o alerta.
 */
export async function checkManutencaoRecorrente(): Promise<{
	notificados: number;
	semMecanico: number;
	suprimidos: number;
}> {
	const vencidos = await listRecurringServiceStatuses({ apenasVencidos: true });

	let notificados = 0;
	let semMecanico = 0;
	let suprimidos = 0;

	for (const status of vencidos) {
		const relatedId = `${status.veiculoId}:${status.servicoId}`;

		if (await jaNotificadoRecentemente(relatedId)) {
			suprimidos++;
			continue;
		}

		const userId = await resolveMecanicoUserId(
			status.ultimaExecucaoMecanicoResponsavelId,
			status.veiculoId,
		);

		if (!userId) {
			semMecanico++;
			console.warn(
				`[cron:manutencao-recorrente] sem mecânico pra notificar (veiculo=${status.veiculoId}, servico=${status.servicoId})`,
			);
			continue;
		}

		const [veiculo] = await db
			.select({ placa: schema.veiculo.placa, modelo: schema.veiculo.modelo })
			.from(schema.veiculo)
			.where(eq(schema.veiculo.id, status.veiculoId))
			.limit(1);

		await db.insert(schema.notification).values({
			userId,
			type: "manutencao_recorrente",
			title: "Manutenção recorrente pendente",
			message: `${status.servicoTitle} — ${veiculo?.modelo ?? "veículo"} (${veiculo?.placa ?? "placa não encontrada"}) está há ${status.diasDesdeUltimaExecucao} dias sem essa manutenção (recomendado: a cada ${status.intervaloDiasRecomendado} dias).`,
			link: `/gerenciar-veiculos/${status.veiculoId}`,
			relatedId,
		});
		notificados++;
	}

	return { notificados, semMecanico, suprimidos };
}
