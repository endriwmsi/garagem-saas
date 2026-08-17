import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { sendPushToUsers } from "#/domain/push/server/send-push-notification";
import { updateAcaoSchema } from "../schemas/acao";

const ORGAO_FIELDS = [
	"statusSpc",
	"statusBoaVista",
	"statusSerasa",
	"statusCenprotNacional",
	"statusCenprotSp",
] as const;

export const updateAcao = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("acoes:manage")])
	.validator(updateAcaoSchema)
	.handler(async ({ data, context }) => {
		const [before] = await db
			.select()
			.from(schema.acao)
			.where(eq(schema.acao.id, data.id))
			.limit(1);

		const [acao] = await db
			.update(schema.acao)
			.set({
				nome: data.nome,
				dataInicio: data.dataInicio ? new Date(data.dataInicio) : null,
				dataFim: data.dataFim ? new Date(data.dataFim) : null,
				responsavel: data.responsavel,
				custoProcesso: data.custoProcesso,
				visivel: data.visivel,
				permiteEnvios: data.permiteEnvios,
				statusSpc: data.statusSpc,
				statusBoaVista: data.statusBoaVista,
				statusSerasa: data.statusSerasa,
				statusCenprotNacional: data.statusCenprotNacional,
				statusCenprotSp: data.statusCenprotSp,
			})
			.where(eq(schema.acao.id, data.id))
			.returning();

		if (!acao) {
			throw new Error("Ação não encontrada.");
		}

		await logAudit({
			userId: context.user.id,
			action: "acoes:update",
			resource: "acao",
			resourceId: acao.id,
		});

		const justCompleted = ORGAO_FIELDS.filter(
			(field) =>
				before?.[field] !== "baixas_completas" &&
				acao[field] === "baixas_completas",
		);

		if (justCompleted.length > 0) {
			const recipients = await db
				.selectDistinct({ userId: schema.serviceRequest.userId })
				.from(schema.serviceRequest)
				.where(eq(schema.serviceRequest.acaoId, acao.id));
			const recipientIds = recipients.map((recipient) => recipient.userId);

			if (recipientIds.length > 0) {
				await Promise.allSettled(
					recipientIds.map((userId) =>
						db.insert(schema.notification).values({
							userId,
							type: "acao_baixa_completa",
							title: "Baixa concluída",
							message: `A baixa da ação "${acao.nome}" foi concluída em um ou mais órgãos.`,
							relatedId: acao.id,
						}),
					),
				);

				try {
					await sendPushToUsers(recipientIds, {
						title: "Baixa concluída",
						body: `A baixa da ação "${acao.nome}" foi concluída em um ou mais órgãos.`,
						link: "/solicitacoes",
					});
				} catch (error) {
					console.error("[update-acao] falha ao enviar push", error);
				}
			}
		}

		return acao;
	});
