import { useMutation } from "@tanstack/react-query";
import { useEffect } from "react";
import { getVapidPublicKey } from "../server/get-vapid-public-key";
import { subscribePush } from "../server/subscribe-push";
import { unsubscribePush } from "../server/unsubscribe-push";

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
	const padding = "=".repeat((4 - (base64.length % 4)) % 4);
	const base64Safe = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
	const rawData = atob(base64Safe);
	const buffer = new ArrayBuffer(rawData.length);
	const view = new Uint8Array(buffer);
	for (let i = 0; i < rawData.length; i++) {
		view[i] = rawData.charCodeAt(i);
	}
	return view;
}

export async function registerServiceWorker(): Promise<
	ServiceWorkerRegistration | undefined
> {
	if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
		return undefined;
	}

	const swUrl = import.meta.env.DEV ? "/src/sw.ts" : "/sw.js";
	return navigator.serviceWorker.register(
		swUrl,
		import.meta.env.DEV ? { type: "module" } : undefined,
	);
}

export function useRegisterServiceWorker(): void {
	useEffect(() => {
		registerServiceWorker().catch((error) => {
			console.error("[push] falha ao registrar service worker", error);
		});
	}, []);
}

export function useSubscribeToPush() {
	return useMutation({
		mutationFn: async (): Promise<{ granted: boolean }> => {
			if (typeof Notification === "undefined") return { granted: false };

			const permission = await Notification.requestPermission();
			if (permission !== "granted") return { granted: false };

			const registration = await registerServiceWorker();
			if (!registration) return { granted: false };

			await navigator.serviceWorker.ready;

			const { publicKey } = await getVapidPublicKey();
			const subscription = await registration.pushManager.subscribe({
				userVisibleOnly: true,
				applicationServerKey: urlBase64ToUint8Array(publicKey),
			});

			const json = subscription.toJSON();
			if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
				return { granted: false };
			}

			await subscribePush({
				data: {
					endpoint: json.endpoint,
					keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
					userAgent: navigator.userAgent,
				},
			});

			return { granted: true };
		},
	});
}

export function useUnsubscribeFromPush() {
	return useMutation({
		mutationFn: async (): Promise<void> => {
			if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
				return;
			}

			const registration = await navigator.serviceWorker.getRegistration();
			const subscription = await registration?.pushManager.getSubscription();
			if (!subscription) return;

			await subscription.unsubscribe();
			await unsubscribePush({ data: { endpoint: subscription.endpoint } });
		},
	});
}
