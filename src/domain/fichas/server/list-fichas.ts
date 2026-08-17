import { createServerFn } from "@tanstack/react-start";
import {
	and,
	asc,
	count,
	desc,
	eq,
	exists,
	ilike,
	or,
	type SQL,
} from "drizzle-orm";
import { requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { listFichasSearchSchema } from "../schemas/ficha";

// "Fichas" = os clientes finais (service_request_customer) enviados em
// qualquer service_request, vistos pela equipe (seat) através de todos os
// members — sem filtro de dono, ao contrário de envios/index para members.
export const listFichas = createServerFn({ method: "GET" })
	.middleware([requirePermission("fichas:read")])
	.validator(listFichasSearchSchema)
	.handler(async ({ data }) => {
		const conditions: SQL[] = [];

		if (data.search.length > 0) {
			const termConditions = data.search.map((value) => {
				const term = `%${value}%`;
				const termOrs = [
					ilike(schema.serviceRequestCustomer.documento, term),
					ilike(schema.user.name, term),
				];
				if (data.matchCustomerName) {
					termOrs.push(
						ilike(schema.serviceRequestCustomer.nome, term),
						exists(
							db
								.select({ id: schema.serviceRequestFieldValue.id })
								.from(schema.serviceRequestFieldValue)
								.where(
									and(
										eq(
											schema.serviceRequestFieldValue.customerId,
											schema.serviceRequestCustomer.id,
										),
										ilike(schema.serviceRequestFieldValue.value, term),
									),
								),
						),
					);
				}
				return or(...termOrs) as SQL;
			});
			conditions.push(or(...termConditions) as SQL);
		}
		if (data.status !== "all") {
			conditions.push(eq(schema.serviceRequestCustomer.status, data.status));
		}
		if (data.acaoId !== "all") {
			conditions.push(eq(schema.serviceRequest.acaoId, data.acaoId));
		}
		if (data.serviceId !== "all") {
			conditions.push(eq(schema.serviceRequest.serviceId, data.serviceId));
		}
		if (data.partnerId !== "all") {
			conditions.push(eq(schema.serviceRequest.userId, data.partnerId));
		}

		const where = conditions.length > 0 ? and(...conditions) : undefined;

		const orderBy =
			data.sort === "name_desc"
				? desc(schema.serviceRequestCustomer.nome)
				: data.sort === "created_desc"
					? desc(schema.serviceRequestCustomer.createdAt)
					: asc(schema.serviceRequestCustomer.nome);

		const baseQuery = db
			.select({
				id: schema.serviceRequestCustomer.id,
				nome: schema.serviceRequestCustomer.nome,
				documento: schema.serviceRequestCustomer.documento,
				status: schema.serviceRequestCustomer.status,
				extracted: schema.serviceRequestCustomer.extracted,
				extractedAt: schema.serviceRequestCustomer.extractedAt,
				createdAt: schema.serviceRequestCustomer.createdAt,
				serviceId: schema.serviceRequest.serviceId,
				serviceTitle: schema.services.title,
				acaoId: schema.serviceRequest.acaoId,
				acaoNome: schema.acao.nome,
				paymentStatus: schema.serviceRequest.paymentStatus,
				paymentMode: schema.serviceRequest.paymentMode,
				partnerName: schema.user.name,
				// Preço unitário pago pelo parceiro por este cliente — o request
				// pode cobrir N clientes com desconto de cupom aplicado no total,
				// então dividimos o total pela quantidade em vez de guardar um
				// valor por cliente à parte (mesmo cálculo de get-fichas-for-extraction.ts).
				requestTotalPriceInCents: schema.serviceRequest.totalPriceInCents,
				requestQuantity: schema.serviceRequest.quantity,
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
			.leftJoin(schema.acao, eq(schema.serviceRequest.acaoId, schema.acao.id))
			.innerJoin(schema.user, eq(schema.serviceRequest.userId, schema.user.id));

		const countQuery = db
			.select({ total: count() })
			.from(schema.serviceRequestCustomer)
			.innerJoin(
				schema.serviceRequest,
				eq(
					schema.serviceRequestCustomer.serviceRequestId,
					schema.serviceRequest.id,
				),
			)
			.innerJoin(schema.user, eq(schema.serviceRequest.userId, schema.user.id));

		const [fichas, [{ total }]] = await Promise.all([
			baseQuery
				.where(where)
				.orderBy(orderBy)
				.limit(data.pageSize)
				.offset((data.page - 1) * data.pageSize),
			countQuery.where(where),
		]);

		return {
			fichas: fichas.map((ficha) => {
				const { requestTotalPriceInCents, requestQuantity, ...rest } = ficha;
				return {
					...rest,
					unitPriceInCents:
						requestQuantity > 0
							? Math.round(requestTotalPriceInCents / requestQuantity)
							: 0,
				};
			}),
			total,
			pageSize: data.pageSize,
			page: data.page,
		};
	});
