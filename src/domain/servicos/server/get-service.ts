import { createServerFn } from "@tanstack/react-start";
import { asc, eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const getService = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("servicos:read")])
	.validator((id: unknown) => (typeof id === "string" ? id : ""))
	.handler(async ({ data: id }) => {
		const [service] = await db
			.select()
			.from(schema.services)
			.where(eq(schema.services.id, id))
			.limit(1);

		if (!service) {
			throw new Error("Serviço não encontrado.");
		}

		const fields = await db
			.select()
			.from(schema.formField)
			.where(eq(schema.formField.serviceId, id))
			.orderBy(asc(schema.formField.order));

		const planRows = service.availableToAllPlans
			? []
			: await db
					.select({ planId: schema.servicePlan.planId })
					.from(schema.servicePlan)
					.where(eq(schema.servicePlan.serviceId, id));

		return { service, fields, planIds: planRows.map((row) => row.planId) };
	});
