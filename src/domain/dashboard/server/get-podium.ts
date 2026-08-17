import { createServerFn } from "@tanstack/react-start";
import { count, desc, eq } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

// Ranking por quantidade de clientes enviados (service_request_customer),
// não por quantidade de solicitações — um envio pode ter N clientes.
export const getPodium = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.handler(async () => {
		const rows = await db
			.select({
				userId: schema.user.id,
				name: schema.user.name,
				image: schema.user.image,
				clientCount: count(schema.serviceRequestCustomer.id),
			})
			.from(schema.serviceRequestCustomer)
			.innerJoin(
				schema.serviceRequest,
				eq(
					schema.serviceRequestCustomer.serviceRequestId,
					schema.serviceRequest.id,
				),
			)
			.innerJoin(schema.user, eq(schema.serviceRequest.userId, schema.user.id))
			.where(eq(schema.user.accountType, "member"))
			.groupBy(schema.user.id, schema.user.name, schema.user.image)
			.orderBy(desc(count(schema.serviceRequestCustomer.id)))
			.limit(5);

		return rows.map((row) => ({
			...row,
			clientCount: Number(row.clientCount),
		}));
	});
