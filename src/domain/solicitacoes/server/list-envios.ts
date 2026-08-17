import { createServerFn } from "@tanstack/react-start";
import { and, count, desc, eq, ilike, type SQL } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { hasPermission } from "#/core/auth/permissions";
import { db, schema } from "#/core/db";
import { listEnviosSearchSchema } from "../schemas/envio";

/**
 * Seats com `envios:read` veem todos os envios; members veem só os próprios
 * — não é um `requirePermission` porque members nunca têm `roleId`.
 */
export const listEnvios = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.validator(listEnviosSearchSchema)
	.handler(async ({ data, context }) => {
		const { user } = context;

		let canReadAll = false;
		if (user.accountType === "seat") {
			if (user.isOwner) {
				canReadAll = true;
			} else if (user.roleId) {
				const [role] = await db
					.select({ permissions: schema.role.permissions })
					.from(schema.role)
					.where(eq(schema.role.id, user.roleId))
					.limit(1);
				canReadAll = hasPermission(role?.permissions, "envios:read");
			}
		}

		const conditions: SQL[] = [];
		if (!canReadAll) {
			conditions.push(eq(schema.serviceRequest.userId, user.id));
		}
		if (data.search) {
			conditions.push(ilike(schema.user.name, `%${data.search}%`));
		}
		if (data.status !== "all") {
			conditions.push(eq(schema.serviceRequest.status, data.status));
		}
		if (data.paymentStatus !== "all") {
			conditions.push(
				eq(schema.serviceRequest.paymentStatus, data.paymentStatus),
			);
		}
		if (data.serviceId !== "all") {
			conditions.push(eq(schema.serviceRequest.serviceId, data.serviceId));
		}

		const where = conditions.length > 0 ? and(...conditions) : undefined;

		const baseQuery = db
			.select({
				id: schema.serviceRequest.id,
				serviceId: schema.serviceRequest.serviceId,
				serviceTitle: schema.services.title,
				userId: schema.serviceRequest.userId,
				userName: schema.user.name,
				quantity: schema.serviceRequest.quantity,
				totalPriceInCents: schema.serviceRequest.totalPriceInCents,
				status: schema.serviceRequest.status,
				paid: schema.serviceRequest.paid,
				paymentStatus: schema.serviceRequest.paymentStatus,
				paymentMode: schema.serviceRequest.paymentMode,
				createdAt: schema.serviceRequest.createdAt,
				acaoId: schema.serviceRequest.acaoId,
				acaoNome: schema.acao.nome,
			})
			.from(schema.serviceRequest)
			.innerJoin(
				schema.services,
				eq(schema.serviceRequest.serviceId, schema.services.id),
			)
			.innerJoin(schema.user, eq(schema.serviceRequest.userId, schema.user.id))
			.leftJoin(schema.acao, eq(schema.serviceRequest.acaoId, schema.acao.id));

		const countQuery = db
			.select({ total: count() })
			.from(schema.serviceRequest)
			.innerJoin(
				schema.services,
				eq(schema.serviceRequest.serviceId, schema.services.id),
			)
			.innerJoin(schema.user, eq(schema.serviceRequest.userId, schema.user.id));

		const [envios, [{ total }]] = await Promise.all([
			baseQuery
				.where(where)
				.orderBy(desc(schema.serviceRequest.createdAt))
				.limit(data.pageSize)
				.offset((data.page - 1) * data.pageSize),
			countQuery.where(where),
		]);

		return {
			envios,
			total,
			pageSize: data.pageSize,
			page: data.page,
		};
	});
