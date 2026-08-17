import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { logAudit } from "#/core/auth/audit";
import { requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

/**
 * Notificação avulsa de um seat pro dono de uma solicitação (seção
 * "gerenciar solicitações") — conteúdo livre, digitado na hora; ainda não
 * temos um catálogo de mensagens padrão, então isto é só o mecanismo.
 */
export const notifyEnvioUser = createServerFn({ method: "POST" })
	.middleware([requirePermission("envios:notify")])
	.validator(
		z.object({
			serviceRequestId: z.string().min(1),
			title: z.string().min(1, "Informe um título."),
			message: z.string().min(1, "Informe uma mensagem."),
		}),
	)
	.handler(async ({ data, context }) => {
		const [request] = await db
			.select({ userId: schema.serviceRequest.userId })
			.from(schema.serviceRequest)
			.where(eq(schema.serviceRequest.id, data.serviceRequestId))
			.limit(1);

		if (!request) {
			throw new Error("Solicitação não encontrada.");
		}

		await db.insert(schema.notification).values({
			userId: request.userId,
			type: "system",
			title: data.title,
			message: data.message,
			relatedId: data.serviceRequestId,
			link: `/solicitacoes/${data.serviceRequestId}`,
		});

		await logAudit({
			userId: context.user.id,
			action: "notify",
			resource: "envios",
			resourceId: data.serviceRequestId,
			metadata: { title: data.title },
		});

		return { success: true as const };
	});
