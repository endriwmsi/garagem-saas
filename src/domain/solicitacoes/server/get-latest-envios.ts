import { createServerFn } from "@tanstack/react-start";
import { desc, eq } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const getLatestEnvios = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.handler(async ({ context }) => {
		const { user } = context;

		return db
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
			.leftJoin(schema.acao, eq(schema.serviceRequest.acaoId, schema.acao.id))
			.where(eq(schema.serviceRequest.userId, user.id))
			.orderBy(desc(schema.serviceRequest.createdAt))
			.limit(5);
	});
