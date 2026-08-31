import { and, eq } from "drizzle-orm";
import { db, schema } from "#/core/db";
import { getActiveWhatsAppClient } from "#/domain/whatsapp/lib/get-active-whatsapp-client";
import { formatCentsToBRL } from "#/shared/lib/utils";

function fillTemplate(
	template: string,
	values: Record<string, string>,
): string {
	return Object.entries(values).reduce(
		(text, [key, value]) => text.replaceAll(`{{${key}}}`, value),
		template,
	);
}

/**
 * Chamada por `update-estagio.ts` depois de mover a OS de estágio — nunca
 * lança: falha de automação (sem provider ativo, sem telefone, erro de
 * rede) não pode derrubar a mudança de estágio em si, só fica registrada na
 * timeline da OS pra alguém perceber.
 */
export async function dispatchEstagioAutomacao(
	ordemServicoId: string,
	estagioId: string,
): Promise<void> {
	const [automacao] = await db
		.select()
		.from(schema.automacao)
		.where(
			and(
				eq(schema.automacao.tipo, "estagio"),
				eq(schema.automacao.estagioId, estagioId),
				eq(schema.automacao.ativo, true),
			),
		)
		.limit(1);

	if (!automacao) return;

	const [os] = await db
		.select({
			clienteNome: schema.cliente.nome,
			clienteTelefone: schema.cliente.telefone,
			veiculoModelo: schema.veiculo.modelo,
			veiculoPlaca: schema.veiculo.placa,
			descricaoAprovacao: schema.ordemServico.descricaoAprovacao,
			valorTotalCentavos: schema.ordemServico.valorTotalCentavos,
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
		.where(eq(schema.ordemServico.id, ordemServicoId))
		.limit(1);

	if (!os) return;

	async function logEvento(descricao: string) {
		await db.insert(schema.ordemServicoEvento).values({
			ordemServicoId,
			tipo: "automacao",
			descricao,
		});
	}

	if (!os.clienteTelefone) {
		await logEvento(
			"Automação de WhatsApp não disparada: cliente sem telefone cadastrado.",
		);
		return;
	}

	const mensagem = fillTemplate(automacao.templateMensagem, {
		cliente: os.clienteNome,
		veiculo: os.veiculoModelo,
		placa: os.veiculoPlaca,
		descricaoAprovacao: os.descricaoAprovacao ?? "",
		valorTotal: formatCentsToBRL(os.valorTotalCentavos),
	});

	try {
		const client = await getActiveWhatsAppClient();
		const result = await client.sendFreeformMessage({
			to: os.clienteTelefone,
			text: mensagem,
		});

		await logEvento(
			result.success
				? "Mensagem de WhatsApp enviada ao cliente (automação de estágio)."
				: `Falha ao enviar WhatsApp: ${result.error ?? "erro desconhecido"}.`,
		);
	} catch (error) {
		await logEvento(
			`Falha ao enviar WhatsApp: ${error instanceof Error ? error.message : "erro desconhecido"}.`,
		);
	}
}
