import { createServerFn } from "@tanstack/react-start";
import { eq, inArray } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import {
	bulkUpdateFichaStatusSchema,
	updateFichaStatusSchema,
} from "../schemas/ficha";

export const updateFichaStatus = createServerFn({ method: "POST" })
	.middleware([requirePermission("fichas:process")])
	.validator(updateFichaStatusSchema)
	.handler(async ({ data, context }) => {
		const [updated] = await db
			.update(schema.serviceRequestCustomer)
			.set({ status: data.status })
			.where(eq(schema.serviceRequestCustomer.id, data.customerId))
			.returning({ id: schema.serviceRequestCustomer.id });

		if (!updated) {
			throw new Error("Cliente não encontrado.");
		}

		await logAudit({
			userId: context.user.id,
			action: "update_status",
			resource: "fichas",
			resourceId: data.customerId,
			metadata: { status: data.status },
		});

		return { id: updated.id };
	});

export const bulkUpdateFichaStatus = createServerFn({ method: "POST" })
	.middleware([requirePermission("fichas:process")])
	.validator(bulkUpdateFichaStatusSchema)
	.handler(async ({ data, context }) => {
		const updated = await db
			.update(schema.serviceRequestCustomer)
			.set({ status: data.status })
			.where(inArray(schema.serviceRequestCustomer.id, data.customerIds))
			.returning({ id: schema.serviceRequestCustomer.id });

		await logAudit({
			userId: context.user.id,
			action: "update_status",
			resource: "fichas",
			resourceId: null,
			metadata: { status: data.status, customerIds: data.customerIds },
		});

		return { count: updated.length };
	});
