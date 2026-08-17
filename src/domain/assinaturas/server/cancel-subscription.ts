import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

// Cancela a própria assinatura (member) — não afeta o acesso já pago do
// período corrente (o gate de acesso em getSubscriptionAccess só bloqueia
// quando o status vira expired/cron ou aqui mesmo, se ainda não havia
// currentPeriodEnd em aberto). Sem recurso Woovi pra cancelar — a
// assinatura é cobrança avulsa manual por ciclo, sem recorrência.
export const cancelSubscription = createServerFn({ method: "POST" })
	.middleware([authMiddleware])
	.handler(async ({ context }) => {
		if (context.user.accountType !== "member") {
			throw new Error("Apenas members possuem assinatura.");
		}

		const [subscription] = await db
			.select()
			.from(schema.subscription)
			.where(eq(schema.subscription.userId, context.user.id))
			.limit(1);

		if (!subscription) {
			throw new Error("Nenhuma assinatura encontrada.");
		}

		await db
			.update(schema.subscription)
			.set({ status: "canceled", canceledAt: new Date() })
			.where(eq(schema.subscription.id, subscription.id));

		return { success: true as const };
	});
