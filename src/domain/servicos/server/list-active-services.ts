import { createServerFn } from "@tanstack/react-start";
import { asc, eq } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { getUserPlanId } from "#/domain/assinaturas/server/get-user-plan-id";
import {
	annotateServicesWithPlanAccess,
	isServiceAllowedForPlan,
} from "./service-plan-access";

/**
 * Catálogo para quem vai solicitar um serviço (members) — só `authMiddleware`,
 * sem `requirePermission`, porque members nunca têm `roleId`/permissões de
 * seat. O catálogo em si não é dado sensível. Nunca filtra por plano — um
 * serviço restrito continua aparecendo, só anotado com `allowedForMyPlan:
 * false`, pra tela mostrar o CTA de upgrade em vez de esconder o serviço.
 */
export const listActiveServices = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.handler(async ({ context }) => {
		const services = await db
			.select()
			.from(schema.services)
			.where(eq(schema.services.isActive, true))
			.orderBy(asc(schema.services.order));

		const planId = await getUserPlanId(context.user.id);
		return annotateServicesWithPlanAccess(services, planId);
	});

export const getServiceForRequest = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.validator((id: unknown) => (typeof id === "string" ? id : ""))
	.handler(async ({ data: id, context }) => {
		const [service] = await db
			.select()
			.from(schema.services)
			.where(eq(schema.services.id, id))
			.limit(1);

		if (!service) {
			throw new Error("Serviço não encontrado.");
		}

		const planId = await getUserPlanId(context.user.id);
		const allowed = await isServiceAllowedForPlan(service, planId);
		if (!allowed) {
			throw new Error("Este serviço não está disponível no seu plano atual.");
		}

		const fields = await db
			.select()
			.from(schema.formField)
			.where(eq(schema.formField.serviceId, id))
			.orderBy(asc(schema.formField.order));

		return { service, fields };
	});
