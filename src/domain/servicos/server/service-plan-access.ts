import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "#/core/db";

/**
 * Único ponto de verdade da regra "esse serviço está liberado pro plano X" —
 * usado tanto pra ANOTAR o catálogo (listActiveServices) quanto pra BLOQUEAR
 * de fato (createEnvio, getServiceForRequest, setReferralCostPrice). Sem
 * plano (null) nunca libera um serviço restrito.
 */
export async function isServiceAllowedForPlan(
	service: { id: string; availableToAllPlans: boolean },
	planId: string | null,
): Promise<boolean> {
	if (service.availableToAllPlans) return true;
	if (!planId) return false;

	const [row] = await db
		.select({ id: schema.servicePlan.id })
		.from(schema.servicePlan)
		.where(
			and(
				eq(schema.servicePlan.serviceId, service.id),
				eq(schema.servicePlan.planId, planId),
			),
		)
		.limit(1);

	return Boolean(row);
}

/**
 * Bulk: mesma regra pra uma lista inteira, sem N+1 (usado no catálogo) — além
 * de `allowedForMyPlan`, também devolve `allowedPlanNames` (nomes de TODOS os
 * planos que liberam o serviço, não só o do usuário atual) pra UI mostrar
 * "disponível nos planos X, Y" no CTA de upgrade.
 */
export async function annotateServicesWithPlanAccess<
	T extends { id: string; availableToAllPlans: boolean },
>(
	services: T[],
	planId: string | null,
): Promise<(T & { allowedForMyPlan: boolean; allowedPlanNames: string[] })[]> {
	const restrictedIds = services
		.filter((service) => !service.availableToAllPlans)
		.map((service) => service.id);

	const grantedIds = new Set<string>();
	const planNamesByService = new Map<string, string[]>();

	if (restrictedIds.length > 0) {
		const rows = await db
			.select({
				serviceId: schema.servicePlan.serviceId,
				planId: schema.servicePlan.planId,
				planName: schema.plan.name,
			})
			.from(schema.servicePlan)
			.innerJoin(schema.plan, eq(schema.servicePlan.planId, schema.plan.id))
			.where(inArray(schema.servicePlan.serviceId, restrictedIds));

		for (const row of rows) {
			if (planId && row.planId === planId) grantedIds.add(row.serviceId);
			const names = planNamesByService.get(row.serviceId) ?? [];
			names.push(row.planName);
			planNamesByService.set(row.serviceId, names);
		}
	}

	return services.map((service) => ({
		...service,
		allowedForMyPlan: service.availableToAllPlans || grantedIds.has(service.id),
		allowedPlanNames: service.availableToAllPlans
			? []
			: (planNamesByService.get(service.id) ?? []),
	}));
}
