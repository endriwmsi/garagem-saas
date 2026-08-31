import { createServerFn } from "@tanstack/react-start";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { getActiveWhatsAppClient } from "../lib/get-active-whatsapp-client";
import { sendTestMessageSchema } from "../schemas/config";

export const sendTestMessage = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("configuracoes:manage")])
	.validator(sendTestMessageSchema)
	.handler(async ({ data }) => {
		const client = await getActiveWhatsAppClient();
		return client.sendFreeformMessage({ to: data.to, text: data.text });
	});
