import { createServerFn } from "@tanstack/react-start";
import { eq, inArray } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { z } from "zod";
import { requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

// Mesmo self-join de list-members.ts/get-member.ts: `referredBy` guarda o
// referralCode de quem indicou, não um id.
const referrer = alias(schema.user, "referrer");

export const getMembersForExport = createServerFn({ method: "POST" })
	.middleware([requirePermission("usuarios:export")])
	.validator(z.object({ userIds: z.array(z.string().min(1)).min(1) }))
	.handler(async ({ data }) => {
		const members = await db
			.select({
				id: schema.user.id,
				name: schema.user.name,
				email: schema.user.email,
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
				referredBy: schema.user.referredBy,
				referrerName: referrer.name,
				referrerEmail: referrer.email,
				commissionsSuspended: schema.user.commissionsSuspended,
				pixKey: schema.user.pixKey,
				planName: schema.plan.name,
				subscriptionStatus: schema.subscription.status,
				subscriptionEndDate: schema.subscription.currentPeriodEnd,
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
			.where(inArray(schema.user.id, data.userIds));

		return members;
	});
