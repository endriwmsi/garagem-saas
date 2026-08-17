import { createServerFn } from "@tanstack/react-start";
import { and, eq } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { requireCreationAllowed } from "#/core/license/cycle";
import { sendPushToUsers } from "#/domain/push/server/send-push-notification";
import { createAcaoSchema } from "../schemas/acao";

export const createAcao = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("acoes:manage")])
	.validator(createAcaoSchema)
	.handler(async ({ data, context }) => {
		await requireCreationAllowed();

		const [acao] = await db
			.insert(schema.acao)
			.values({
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
				createdById: context.user.id,
			})
			.returning();

		await logAudit({
			userId: context.user.id,
			action: "acoes:create",
			resource: "acao",
			resourceId: acao.id,
		});

		if (acao.visivel) {
			const members = await db
				.select({ id: schema.user.id })
				.from(schema.user)
				.where(
					and(
						eq(schema.user.accountType, "member"),
						eq(schema.user.banned, false),
						eq(schema.user.isOwner, false),
					),
				);
			const memberIds = members.map((member) => member.id);

			if (memberIds.length > 0) {
				await Promise.allSettled(
					memberIds.map((userId) =>
						db.insert(schema.notification).values({
							userId,
							type: "new_acao",
							title: "Nova ação disponível",
							message: `A ação "${acao.nome}" está disponível para envios.`,
							relatedId: acao.id,
						}),
					),
				);

				try {
					await sendPushToUsers(memberIds, {
						title: "Nova ação disponível",
						body: `A ação "${acao.nome}" está disponível para envios.`,
						link: "/solicitacoes/nova",
					});
				} catch (error) {
					console.error("[create-acao] falha ao enviar push", error);
				}
			}
		}

		return acao;
	});
