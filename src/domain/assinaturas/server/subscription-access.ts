import { count, eq } from "drizzle-orm";
import { db, schema } from "#/core/db";

/**
 * Acesso à área logada exige `status` em `trial` (dentro do prazo) ou
 * `active` (seção 5.8). Se a instalação ainda não tem nenhum plano
 * cadastrado, ninguém é bloqueado — evita um deadlock de bootstrap onde o
 * primeiro member nunca consegue acessar a plataforma para nada ser
 * configurado.
 *
 * Chamada em todo `beforeLoad` do grupo `(dashboard)` (seção 2), ou seja, a
 * cada troca de tela — por isso só paga a segunda query (`count` em `plan`)
 * no caso raro de o member ainda não ter nenhuma `subscription`; quem já
 * assinou (o caso comum, em toda navegação seguinte) resolve com 1 query só.
 */
export async function getSubscriptionAccess(userId: string): Promise<{
	allowed: boolean;
	subscription: typeof schema.subscription.$inferSelect | null;
}> {
	const [subscription] = await db
		.select()
		.from(schema.subscription)
		.where(eq(schema.subscription.userId, userId))
		.limit(1);

	if (!subscription) {
		const [{ value: planCount }] = await db
			.select({ value: count() })
			.from(schema.plan);

		return { allowed: planCount === 0, subscription: null };
	}

	if (subscription.status === "active") {
		return { allowed: true, subscription };
	}

	if (subscription.status === "trial") {
		const stillInTrial =
			!subscription.trialExpiresAt || subscription.trialExpiresAt > new Date();
		return { allowed: stillInTrial, subscription };
	}

	// Cancelamento (pelo member, `cancel-subscription.ts`) não corta acesso na
	// hora — só interrompe a renovação futura. Honra o que já foi
	// pago/contratado: `currentPeriodEnd` se veio de um período pago,
	// `trialExpiresAt` se cancelou ainda em trial (currentPeriodEnd fica null
	// nesse caso). Revogação administrativa (`admin-revoke-subscription.ts`)
	// já grava `currentPeriodEnd` igual a agora, então cai aqui e bloqueia
	// imediatamente sem precisar de um branch à parte.
	if (subscription.status === "canceled") {
		const referenceEnd =
			subscription.currentPeriodEnd ?? subscription.trialExpiresAt;
		const stillInPeriod = referenceEnd !== null && referenceEnd > new Date();
		return { allowed: stillInPeriod, subscription };
	}

	return { allowed: false, subscription };
}
