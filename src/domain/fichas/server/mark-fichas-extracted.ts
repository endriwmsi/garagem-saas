import { createServerFn } from "@tanstack/react-start";
import { and, eq, inArray } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { markFichasExtractedSchema } from "../schemas/ficha";

/**
 * Marca os clientes selecionados como já extraídos, após o client montar e
 * baixar a planilha/zip com sucesso. Filtrado por `serviceId` pela mesma
 * razão de `get-fichas-for-extraction.ts` — um id de outro serviço é
 * ignorado, não gera erro nem marca nada fora do escopo pedido.
 */
export const markFichasExtracted = createServerFn({ method: "POST" })
	.middleware([requirePermission("fichas:process")])
	.validator(markFichasExtractedSchema)
	.handler(async ({ data, context }) => {
		const customerRows = await db
			.select({ id: schema.serviceRequestCustomer.id })
			.from(schema.serviceRequestCustomer)
			.innerJoin(
				schema.serviceRequest,
				eq(
					schema.serviceRequestCustomer.serviceRequestId,
					schema.serviceRequest.id,
				),
			)
			.where(
				and(
					inArray(schema.serviceRequestCustomer.id, data.customerIds),
					eq(schema.serviceRequest.serviceId, data.serviceId),
				),
			);

		const customerIds = customerRows.map((c) => c.id);
		if (customerIds.length === 0) {
			throw new Error("Nenhum cliente válido para marcar como extraído.");
		}

		await db
			.update(schema.serviceRequestCustomer)
			.set({ extracted: true, extractedAt: new Date() })
			.where(inArray(schema.serviceRequestCustomer.id, customerIds));

		await logAudit({
			userId: context.user.id,
			action: "extract",
			resource: "fichas",
			resourceId: data.serviceId,
			metadata: { customerIds },
		});

		return { count: customerIds.length };
	});
