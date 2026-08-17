import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "#/core/auth/middleware";
import { getSubscriptionAccess } from "./subscription-access";

// Usado no `beforeLoad` da área logada para membros — reforçado de novo
// dentro de cada server function sensível não é necessário aqui porque
// members não têm nada a "mutar" fora do fluxo normal (diferente de
// aprovação/capacidade, que têm dois pontos de checagem).
export const getMySubscriptionAccess = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.handler(async ({ context }) => {
		if (context.user.accountType !== "member") {
			return { allowed: true, subscription: null };
		}
		return getSubscriptionAccess(context.user.id);
	});
