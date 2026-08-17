import { and, eq, gte, lte, notInArray } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { db, schema } from "#/core/db";
import { sendPushToUser } from "#/domain/push/server/send-push-notification";
import { acaoPaymentPendingEmail } from "#/shared/lib/email-templates";
import { sendEmail } from "#/shared/lib/resend";
import { formatCentsToBRL } from "#/shared/lib/utils";

const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;
const NOTICE_LINK = "/solicitacoes?paymentStatus=pending";

/**
 * Cron diário: avisa members com solicitações não pagas de serviços que
 * exigem pagamento antecipado (`services.allowsSuccessPayment=false`)
 * quando a ação vinculada está a menos de 24h do `dataFim`. Roda todo dia
 * sem flag de "já notificado" — a janela de 24h deixa de bater sozinha no
 * dia seguinte (dataFim já passado), então não há duplicidade a controlar.
 */
export async function checkAcaoPaymentPending(): Promise<{
	acoes: number;
	warned: number;
}> {
	const now = new Date();
	const windowEnd = new Date(now.getTime() + MS_PER_DAY);

	const acoesEncerrando = await db
		.select()
		.from(schema.acao)
		.where(
			and(gte(schema.acao.dataFim, now), lte(schema.acao.dataFim, windowEnd)),
		);

	let warned = 0;

	for (const acaoRow of acoesEncerrando) {
		if (!acaoRow.dataFim) continue;
		const dataFim = acaoRow.dataFim;

		const pendentes = await db
			.select({
				userId: schema.serviceRequest.userId,
				totalPriceInCents: schema.serviceRequest.totalPriceInCents,
			})
			.from(schema.serviceRequest)
			.innerJoin(
				schema.services,
				eq(schema.serviceRequest.serviceId, schema.services.id),
			)
			.where(
				and(
					eq(schema.serviceRequest.acaoId, acaoRow.id),
					eq(schema.serviceRequest.paid, false),
					eq(schema.services.allowsSuccessPayment, false),
					notInArray(schema.serviceRequest.status, ["cancelled", "rejected"]),
				),
			);

		if (pendentes.length === 0) continue;

		const byUser = new Map<string, { count: number; totalInCents: number }>();
		for (const row of pendentes) {
			const entry = byUser.get(row.userId) ?? { count: 0, totalInCents: 0 };
			entry.count += 1;
			entry.totalInCents += row.totalPriceInCents;
			byUser.set(row.userId, entry);
		}

		const remainingHours = Math.max(
			1,
			Math.round((dataFim.getTime() - now.getTime()) / MS_PER_HOUR),
		);

		for (const [userId, { count, totalInCents }] of byUser) {
			const [member] = await db
				.select({ email: schema.user.email, name: schema.user.name })
				.from(schema.user)
				.where(eq(schema.user.id, userId))
				.limit(1);

			if (!member) continue;

			// E-mail, notificação in-app e push são canais independentes — falha
			// em um não pode travar os outros nem o restante do loop (mesmo
			// motivo do check-subscription-expiration).
			try {
				await sendEmail({
					to: member.email,
					...acaoPaymentPendingEmail({
						name: member.name,
						acaoNome: acaoRow.nome,
						remainingHours,
						count,
						totalLabel: formatCentsToBRL(totalInCents),
					}),
				});
			} catch (error) {
				console.error(
					`[check-acao-payment-pending] falha ao enviar e-mail (acao ${acaoRow.id}, user ${userId})`,
					error,
				);
			}

			try {
				await db.insert(schema.notification).values({
					userId,
					type: "acao_payment_pending",
					title: "Ação prestes a encerrar com solicitações não pagas",
					message: `A ação "${acaoRow.nome}" encerra em breve e você tem ${count} solicitação(ões) não paga(s), totalizando ${formatCentsToBRL(totalInCents)}.`,
					relatedId: acaoRow.id,
					link: NOTICE_LINK,
				});
			} catch (error) {
				console.error(
					`[check-acao-payment-pending] falha ao registrar notificação (acao ${acaoRow.id}, user ${userId})`,
					error,
				);
			}

			await sendPushToUser(userId, {
				title: "Ação prestes a encerrar",
				body: `Você tem ${count} solicitação(ões) não paga(s) na ação "${acaoRow.nome}".`,
				link: NOTICE_LINK,
			});

			warned += 1;
		}
	}

	await logAudit({
		userId: null,
		action: "crons:check_acao_payment_pending",
		resource: "acao",
		metadata: { acoesEncerrando: acoesEncerrando.length, warned },
	});

	return { acoes: acoesEncerrando.length, warned };
}
