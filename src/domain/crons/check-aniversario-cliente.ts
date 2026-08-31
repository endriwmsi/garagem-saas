import { and, eq, isNotNull, sql } from "drizzle-orm";
import { db, schema } from "#/core/db";
import { getActiveWhatsAppClient } from "#/domain/whatsapp/lib/get-active-whatsapp-client";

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
 * Cron diário (Fase 10) — dispara "feliz aniversário" pros clientes cujo
 * `dataNascimento` bate mês/dia com hoje. Sem automação "aniversario" ativa
 * configurada ou sem provider de WhatsApp ativo, não faz nada (não é erro,
 * só não tem o que disparar ainda).
 */
export async function checkAniversarioCliente(): Promise<{
	enviados: number;
	falhas: number;
}> {
	const [automacao] = await db
		.select()
		.from(schema.automacao)
		.where(
			and(
				eq(schema.automacao.tipo, "aniversario"),
				eq(schema.automacao.ativo, true),
			),
		)
		.limit(1);

	if (!automacao) {
		return { enviados: 0, falhas: 0 };
	}

	const aniversariantes = await db
		.select({
			id: schema.cliente.id,
			nome: schema.cliente.nome,
			telefone: schema.cliente.telefone,
		})
		.from(schema.cliente)
		.where(
			and(
				isNotNull(schema.cliente.dataNascimento),
				isNotNull(schema.cliente.telefone),
				sql`extract(month from ${schema.cliente.dataNascimento}) = extract(month from current_date)`,
				sql`extract(day from ${schema.cliente.dataNascimento}) = extract(day from current_date)`,
			),
		);

	if (aniversariantes.length === 0) {
		return { enviados: 0, falhas: 0 };
	}

	const client = await getActiveWhatsAppClient();

	let enviados = 0;
	let falhas = 0;

	for (const cliente of aniversariantes) {
		if (!cliente.telefone) continue;

		const mensagem = fillTemplate(automacao.templateMensagem, {
			cliente: cliente.nome,
		});

		const result = await client.sendFreeformMessage({
			to: cliente.telefone,
			text: mensagem,
		});

		if (result.success) {
			enviados++;
		} else {
			falhas++;
			console.error(
				`[cron:aniversario] falha ao enviar pra ${cliente.id}: ${result.error}`,
			);
		}
	}

	return { enviados, falhas };
}
