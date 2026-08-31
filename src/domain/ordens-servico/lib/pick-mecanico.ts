import { and, asc, eq, isNotNull } from "drizzle-orm";
import { schema } from "#/core/db";
import type { Transaction } from "#/core/db/transactional";

// Depois de parado tempo suficiente num estágio marcado `liberaMecanico`
// (ex.: "Pronto"), o mecânico responsável volta a contar como disponível pra
// receber uma OS nova mesmo sem ter concluído a atual.
const LIBERA_MECANICO_APOS_HORAS = 4;

/**
 * Escolhe o mecânico menos ocupado pra ser o responsável automático de uma OS
 * nova — quem não tem nenhuma OS em aberto, ou está mais perto de terminar a
 * que tem. Roda dentro da mesma transação de criação da OS
 * (`create-ordem-servico.ts`) pra não deixar duas criações concorrentes
 * lerem o mesmo estado "antes" da outra escrever.
 *
 * Retorna `null` se não houver nenhum funcionário com role "Mecânico" — a OS
 * nasce sem responsável, mesmo comportamento de hoje quando ninguém é
 * selecionado manualmente.
 */
export async function pickMecanicoDisponivel(
	tx: Transaction,
): Promise<string | null> {
	const mecanicos = await tx
		.select({
			funcionarioId: schema.funcionario.id,
			createdAt: schema.funcionario.createdAt,
		})
		.from(schema.funcionario)
		.innerJoin(schema.user, eq(schema.user.id, schema.funcionario.userId))
		.innerJoin(schema.role, eq(schema.role.id, schema.user.roleId))
		.where(and(eq(schema.role.name, "Mecânico"), eq(schema.user.banned, false)))
		.orderBy(asc(schema.funcionario.createdAt));

	if (mecanicos.length === 0) {
		return null;
	}

	const osAbertas = await tx
		.select({
			funcionarioId: schema.ordemServico.mecanicoResponsavelId,
			estagioOrdem: schema.estagioFunil.ordem,
			estagioLiberaMecanico: schema.estagioFunil.liberaMecanico,
			estagioAlteradoEm: schema.ordemServico.estagioAlteradoEm,
		})
		.from(schema.ordemServico)
		.innerJoin(
			schema.estagioFunil,
			eq(schema.estagioFunil.id, schema.ordemServico.estagioId),
		)
		.where(isNotNull(schema.ordemServico.mecanicoResponsavelId));

	const limiteLiberacao = new Date(
		Date.now() - LIBERA_MECANICO_APOS_HORAS * 60 * 60 * 1000,
	);

	const maiorOrdem = Math.max(0, ...osAbertas.map((os) => os.estagioOrdem));

	type Ocupacao = { count: number; maiorOrdemOcupada: number };
	const ocupacaoPorFuncionario = new Map<string, Ocupacao>();

	for (const os of osAbertas) {
		if (!os.funcionarioId) continue;

		const ehTerminal = os.estagioOrdem === maiorOrdem;
		const liberadoPorTempo =
			os.estagioLiberaMecanico && os.estagioAlteradoEm <= limiteLiberacao;
		const ocupada = !ehTerminal && !liberadoPorTempo;
		if (!ocupada) continue;

		const atual = ocupacaoPorFuncionario.get(os.funcionarioId) ?? {
			count: 0,
			maiorOrdemOcupada: -1,
		};
		ocupacaoPorFuncionario.set(os.funcionarioId, {
			count: atual.count + 1,
			maiorOrdemOcupada: Math.max(atual.maiorOrdemOcupada, os.estagioOrdem),
		});
	}

	let escolhido = mecanicos[0];
	let escolhidoOcupacao = ocupacaoPorFuncionario.get(
		escolhido.funcionarioId,
	) ?? {
		count: 0,
		maiorOrdemOcupada: -1,
	};

	for (const mecanico of mecanicos.slice(1)) {
		const ocupacao = ocupacaoPorFuncionario.get(mecanico.funcionarioId) ?? {
			count: 0,
			maiorOrdemOcupada: -1,
		};

		const menosOcupado = ocupacao.count < escolhidoOcupacao.count;
		const empatadoMaisPerto =
			ocupacao.count === escolhidoOcupacao.count &&
			ocupacao.maiorOrdemOcupada > escolhidoOcupacao.maiorOrdemOcupada;

		if (menosOcupado || empatadoMaisPerto) {
			escolhido = mecanico;
			escolhidoOcupacao = ocupacao;
		}
	}

	return escolhido.funcionarioId;
}
