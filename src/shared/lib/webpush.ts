import {
	buildPushPayload,
	type PushMessage,
	type PushSubscription,
	type VapidKeys,
} from "@block65/webcrypto-web-push";
import { requireEnv } from "./env";

// Cliente de Web Push (protocolo padrão, VAPID) via Web Crypto — roda em
// Cloudflare Workers (só usa `crypto.subtle`, ao contrário do pacote `web-push`
// do npm que exige `node:crypto` de verdade e não funciona em Workers mesmo
// com `nodejs_compat`).
export interface PushNotificationPayload {
	title: string;
	body: string;
	link?: string;
}

export class WebPushGoneError extends Error {}

function getVapidKeys(): VapidKeys {
	return {
		subject: requireEnv("VAPID_SUBJECT"),
		publicKey: requireEnv("VAPID_PUBLIC_KEY"),
		privateKey: requireEnv("VAPID_PRIVATE_KEY"),
	};
}

export async function sendWebPush(
	subscription: { endpoint: string; p256dh: string; auth: string },
	payload: PushNotificationPayload,
): Promise<void> {
	const message: PushMessage = {
		data: JSON.stringify(payload),
		options: { ttl: 60 },
	};

	const pushSubscription: PushSubscription = {
		endpoint: subscription.endpoint,
		expirationTime: null,
		keys: { p256dh: subscription.p256dh, auth: subscription.auth },
	};

	const requestInit = await buildPushPayload(
		message,
		pushSubscription,
		getVapidKeys(),
	);
	const response = await fetch(subscription.endpoint, {
		...requestInit,
		body: new Uint8Array(requestInit.body),
	});

	if (response.status === 404 || response.status === 410) {
		throw new WebPushGoneError(
			`Push subscription gone: ${subscription.endpoint}`,
		);
	}
	if (!response.ok) {
		throw new Error(`Falha ao enviar push (${response.status})`);
	}
}
