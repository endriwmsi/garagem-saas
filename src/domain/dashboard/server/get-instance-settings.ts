import { createServerFn } from "@tanstack/react-start";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { getInstanceSettingsRow } from "../lib/get-instance-settings-row";

export const getInstanceSettings = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("configuracoes:manage")])
	.handler(async () => {
		return getInstanceSettingsRow();
	});
