/// <reference lib="webworker" />
import { Serwist } from "serwist";

declare const self: ServiceWorkerGlobalScope;

// Sem precache — o app depende 100% de dados ao vivo (server functions, DB,
// PIX), cache de asset estático não tem valor real aqui. Serwist só cuida do
// lifecycle (skipWaiting/clientsClaim); push/notificationclick são listeners
// próprios, sem relação com o runtime de cache do Serwist.
const serwist = new Serwist({ skipWaiting: true, clientsClaim: true });

self.addEventListener("install", (event) => {
	serwist.handleInstall(event);
});

self.addEventListener("activate", (event) => {
	serwist.handleActivate(event);
});

self.addEventListener("push", (event) => {
	const payload = event.data?.json() ?? {};

	event.waitUntil(
		self.registration.showNotification(payload.title ?? "Plataforma", {
			body: payload.body,
			icon: "/logo192.png",
			badge: "/logo192.png",
			data: { link: payload.link ?? "/" },
		}),
	);
});

self.addEventListener("notificationclick", (event) => {
	event.notification.close();
	const link = event.notification.data?.link ?? "/";

	event.waitUntil(
		self.clients
			.matchAll({ type: "window", includeUncontrolled: true })
			.then((list) => {
				const existing = list.find((client) => client.url.includes(link));
				return existing ? existing.focus() : self.clients.openWindow(link);
			}),
	);
});
