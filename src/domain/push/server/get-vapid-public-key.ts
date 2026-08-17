import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "#/core/auth/middleware";
import { requireEnv } from "#/shared/lib/env";

export const getVapidPublicKey = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.handler(async () => {
		return { publicKey: requireEnv("VAPID_PUBLIC_KEY") };
	});
