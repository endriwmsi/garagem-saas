import { createServerFn } from "@tanstack/react-start";
import { and, desc, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

// pix_charge não tem coluna de "propósito" — as únicas duas origens de
// inserção são activate-subscription.ts (assinatura) e create-pix-charge.ts
// (envios/solicitações, sempre linkado via service_request.pixChargeId).
// Então cobrança de assinatura = pix_charge do usuário sem nenhuma
// service_request apontando pra ela.
export const getMemberSubscriptionPayments = createServerFn({ method: "GET" })
	.middleware([requirePermission("usuarios:read")])
	.validator(z.object({ userId: z.string().min(1) }))
	.handler(async ({ data }) => {
		const rows = await db
			.select({
				id: schema.pixCharge.id,
				totalAmountInCents: schema.pixCharge.totalAmountInCents,
				status: schema.pixCharge.status,
				createdAt: schema.pixCharge.createdAt,
				confirmedAt: schema.pixCharge.confirmedAt,
			})
			.from(schema.pixCharge)
			.leftJoin(
				schema.serviceRequest,
				eq(schema.serviceRequest.pixChargeId, schema.pixCharge.id),
			)
			.where(
				and(
					eq(schema.pixCharge.userId, data.userId),
					isNull(schema.serviceRequest.id),
				),
			)
			.orderBy(desc(schema.pixCharge.createdAt));

		return rows;
	});
