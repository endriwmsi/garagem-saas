import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

/**
 * Exclui uma solicitação de serviço (seção "gerenciar solicitações"). Bloqueada
 * se já existir comissão gerada a partir dela — nunca some silenciosamente
 * com histórico financeiro já processado pela rede. `coupon_usage` não tem
 * o mesmo peso (é só rastreio de uso), então é limpo antes de excluir.
 * `service_request_customer`/`_field_value`/`_document`/`public_submission`
 * têm `onDelete: cascade` até a solicitação, não precisam de limpeza manual.
 */
export const deleteEnvio = createServerFn({ method: "POST" })
	.middleware([requirePermission("envios:delete")])
	.validator((id: unknown) => (typeof id === "string" ? id : ""))
	.handler(async ({ data: serviceRequestId, context }) => {
		const [request] = await db
			.select({ id: schema.serviceRequest.id })
			.from(schema.serviceRequest)
			.where(eq(schema.serviceRequest.id, serviceRequestId))
			.limit(1);

		if (!request) {
			throw new Error("Solicitação não encontrada.");
		}

		const [commission] = await db
			.select({ id: schema.commission.id })
			.from(schema.commission)
			.where(eq(schema.commission.serviceRequestId, serviceRequestId))
			.limit(1);

		if (commission) {
			throw new Error(
				"Esta solicitação já gerou comissão na rede e não pode ser excluída.",
			);
		}

		await db
			.delete(schema.couponUsage)
			.where(eq(schema.couponUsage.serviceRequestId, serviceRequestId));

		await db
			.delete(schema.serviceRequest)
			.where(eq(schema.serviceRequest.id, serviceRequestId));

		await logAudit({
			userId: context.user.id,
			action: "delete",
			resource: "envios",
			resourceId: serviceRequestId,
		});

		return { success: true as const };
	});
