import { eq } from "drizzle-orm";
import { db, schema } from "#/core/db";
import { dispatchEstagioAutomacao } from "#/domain/automacoes/lib/dispatch-estagio-automacao";

/**
 * Move uma OS pra outro estágio — usado tanto pelo kanban
 * (`server/update-estagio.ts`) quanto pelo avanço via painel de mecânicos
 * (`server/avancar-etapa-kiosk.ts`), cada um com sua própria checagem de
 * permissão/ownership antes de chamar isto. Nunca bloqueia a resposta por
 * falha de automação — vira evento na timeline, não erro pra quem moveu.
 */
export async function moverParaEstagio(
	ordemServicoId: string,
	novoEstagioId: string,
	origem?: string,
) {
	const [estagio] = await db
		.select({ nome: schema.estagioFunil.nome })
		.from(schema.estagioFunil)
		.where(eq(schema.estagioFunil.id, novoEstagioId))
		.limit(1);

	if (!estagio) {
		throw new Error("Estágio não encontrado.");
	}

	const [ordemServico] = await db
		.update(schema.ordemServico)
		.set({ estagioId: novoEstagioId, estagioAlteradoEm: new Date() })
		.where(eq(schema.ordemServico.id, ordemServicoId))
		.returning();

	if (!ordemServico) {
		throw new Error("Ordem de serviço não encontrada.");
	}

	const descricao = origem
		? `Movida para "${estagio.nome}" (${origem}).`
		: `Movida para "${estagio.nome}".`;

	await db.insert(schema.ordemServicoEvento).values({
		ordemServicoId,
		tipo: "mudanca_estagio",
		descricao,
	});

	await dispatchEstagioAutomacao(ordemServicoId, novoEstagioId);

	return ordemServico;
}
