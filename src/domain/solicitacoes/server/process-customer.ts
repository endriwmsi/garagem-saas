import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { processCustomerSchema } from "../schemas/envio";

export const processCustomer = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("envios:process")])
	.validator(processCustomerSchema)
	.handler(async ({ data, context }) => {
		const [customer] = await db
			.update(schema.serviceRequestCustomer)
			.set({
				status: data.status,
				observacao: data.observacao,
				processedAt: new Date(),
				processedById: context.user.id,
			})
			.where(eq(schema.serviceRequestCustomer.id, data.customerId))
			.returning();

		if (!customer) {
			throw new Error("Cliente não encontrado.");
		}

		await logAudit({
			userId: context.user.id,
			action: "envios:process_customer",
			resource: "service_request_customer",
			resourceId: customer.id,
			metadata: { status: data.status },
		});

		return customer;
	});
