import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { z } from "zod";
import { requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

// Mesmo self-join de list-members.ts: `referredBy` guarda o referralCode de
// quem indicou, não um id.
const referrer = alias(schema.user, "referrer");

export const getMember = createServerFn({ method: "GET" })
	.middleware([requirePermission("usuarios:read")])
	.validator(z.object({ userId: z.string().min(1) }))
	.handler(async ({ data }) => {
		const [member] = await db
			.select({
				id: schema.user.id,
				name: schema.user.name,
				email: schema.user.email,
				image: schema.user.image,
				phone: schema.user.phone,
				cpf: schema.user.cpf,
				cnpj: schema.user.cnpj,
				street: schema.user.street,
				number: schema.user.number,
				complement: schema.user.complement,
				neighborhood: schema.user.neighborhood,
				city: schema.user.city,
				uf: schema.user.uf,
				cep: schema.user.cep,
				approved: schema.user.approved,
				banned: schema.user.banned,
				banReason: schema.user.banReason,
				referralCode: schema.user.referralCode,
				referrerName: referrer.name,
				referrerEmail: referrer.email,
				planName: schema.plan.name,
				planIsDefault: schema.plan.isDefault,
				subscriptionStatus: schema.subscription.status,
				subscriptionEndDate: schema.subscription.currentPeriodEnd,
				subscriptionTrialExpiresAt: schema.subscription.trialExpiresAt,
				lastLoginAt: schema.user.lastLoginAt,
				createdAt: schema.user.createdAt,
			})
			.from(schema.user)
			.leftJoin(referrer, eq(referrer.referralCode, schema.user.referredBy))
			.leftJoin(
				schema.subscription,
				eq(schema.subscription.userId, schema.user.id),
			)
			.leftJoin(schema.plan, eq(schema.plan.id, schema.subscription.planId))
			.where(eq(schema.user.id, data.userId))
			.limit(1);

		if (!member) {
			throw new Error("Usuário não encontrado.");
		}

		return member;
	});
