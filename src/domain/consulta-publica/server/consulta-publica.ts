import { createServerFn } from "@tanstack/react-start";
import { and, desc, eq, or, sql } from "drizzle-orm";
import { db, schema } from "#/core/db";
import { consultaPublicaSchema } from "../../solicitacoes/schemas/envio";
import { ORGAO_FIELDS } from "../lib/consulta";
import type { ConsultaResultItem, OrgaoStatus } from "../types/consulta";

/**
 * Sem sessão (seção 5.4) — `WHERE documento = $1` direto, é por isso que o
 * campo é indexado desde o desenho da tabela. Expõe o nome do member/parceiro
 * responsável pelo envio (não o `userId`), a pedido explícito do produto.
 *
 * Visibilidade: só aparece cliente de serviço que exige ação (campanha,
 * cujo progresso de baixa faz sentido mostrar), já pago, ou que permite
 * pagamento após êxito (o cliente tem interesse em acompanhar o processo
 * antes de pagar). Serviço fora desses 3 critérios nunca aparece aqui.
 */
export const consultaPublica = createServerFn({ method: "POST" })
	.validator(consultaPublicaSchema)
	.handler(async ({ data }): Promise<ConsultaResultItem[]> => {
		const documento = data.documento.replace(/\D/g, "");

		const rows = await db
			.select({
				customerId: schema.serviceRequestCustomer.id,
				nome: schema.serviceRequestCustomer.nome,
				status: schema.serviceRequestCustomer.status,
				enviadoEm: schema.serviceRequestCustomer.createdAt,
				serviceTitle: schema.services.title,
				parceiroNome: schema.user.name,
				acaoId: schema.acao.id,
				acaoNome: schema.acao.nome,
				statusSpc: schema.acao.statusSpc,
				statusBoaVista: schema.acao.statusBoaVista,
				statusSerasa: schema.acao.statusSerasa,
				statusCenprotNacional: schema.acao.statusCenprotNacional,
				statusCenprotSp: schema.acao.statusCenprotSp,
			})
			.from(schema.serviceRequestCustomer)
			.innerJoin(
				schema.serviceRequest,
				eq(
					schema.serviceRequestCustomer.serviceRequestId,
					schema.serviceRequest.id,
				),
			)
			.innerJoin(
				schema.services,
				eq(schema.serviceRequest.serviceId, schema.services.id),
			)
			.innerJoin(schema.user, eq(schema.serviceRequest.userId, schema.user.id))
			.leftJoin(schema.acao, eq(schema.serviceRequest.acaoId, schema.acao.id))
			.where(
				and(
					eq(
						sql`regexp_replace(${schema.serviceRequestCustomer.documento}, '\D', '', 'g')`,
						documento,
					),
					or(
						eq(schema.services.requiresAcao, true),
						eq(schema.serviceRequest.paid, true),
						eq(schema.services.allowsSuccessPayment, true),
					),
				),
			)
			.orderBy(desc(schema.serviceRequestCustomer.createdAt));

		return rows.map((row) => ({
			customerId: row.customerId,
			nome: row.nome,
			status: row.status,
			enviadoEm: row.enviadoEm,
			serviceTitle: row.serviceTitle,
			parceiroNome: row.parceiroNome,
			acao: row.acaoId
				? {
						id: row.acaoId,
						nome: row.acaoNome ?? row.serviceTitle,
						orgaos: ORGAO_FIELDS.map(({ field, label, column }) => ({
							field,
							label,
							// Leftjoin tipa toda coluna de `acao` como nullable, mas
							// `acaoId` presente garante que a row inteira veio do join.
							status: row[column] as OrgaoStatus,
						})),
					}
				: null,
		}));
	});
