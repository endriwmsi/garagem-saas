import { eq, inArray } from "drizzle-orm";
import { db, schema } from "#/core/db";
import {
	type PushNotificationPayload,
	sendWebPush,
	WebPushGoneError,
} from "#/shared/lib/webpush";

// Funções internas (não `createServerFn`) — chamadas direto de outros módulos
// de servidor (processar comissão, crons, criar/atualizar ação). Uma falha de
// push nunca deve derrubar quem chamou, por isso nunca lança: erro genérico só
// loga; subscription expirada (404/410) é limpa do banco.
async function sendToSubscription(
	subscription: {
		id: string;
		endpoint: string;
		p256dh: string;
		auth: string;
	},
	payload: PushNotificationPayload,
): Promise<void> {
	try {
		await sendWebPush(subscription, payload);
	} catch (error) {
		if (error instanceof WebPushGoneError) {
			await db
				.delete(schema.pushSubscription)
				.where(eq(schema.pushSubscription.id, subscription.id));
			return;
		}
		console.error("[push] falha ao enviar notificação", error);
	}
}

export async function sendPushToUsers(
	userIds: string[],
	payload: PushNotificationPayload,
): Promise<void> {
	if (userIds.length === 0) return;

	const subscriptions = await db
		.select()
		.from(schema.pushSubscription)
		.where(inArray(schema.pushSubscription.userId, userIds));

	await Promise.allSettled(
		subscriptions.map((subscription) =>
			sendToSubscription(subscription, payload),
		),
	);
}

export async function sendPushToUser(
	userId: string,
	payload: PushNotificationPayload,
): Promise<void> {
	return sendPushToUsers([userId], payload);
}
