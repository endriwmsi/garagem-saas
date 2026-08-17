import { createServerFn } from "@tanstack/react-start";
import {
	and,
	asc,
	count,
	desc,
	eq,
	ilike,
	isNull,
	or,
	type SQL,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { listMembersSearchSchema } from "../schemas/member";

// Self-join para resolver "indicado por": `user.referredBy` guarda o
// referralCode de quem indicou, não o id (não é FK de verdade) — bate por
// código contra a mesma tabela via alias.
const referrer = alias(schema.user, "referrer");

export const listMembers = createServerFn({ method: "GET" })
	.middleware([requirePermission("usuarios:read")])
	.validator(listMembersSearchSchema)
	.handler(async ({ data }) => {
		const conditions: SQL[] = [eq(schema.user.accountType, "member")];

		if (data.search) {
			const term = `%${data.search}%`;
			conditions.push(
				or(
					ilike(schema.user.name, term),
					ilike(schema.user.email, term),
					ilike(schema.user.phone, term),
				) as SQL,
			);
		}
		if (data.status === "approved") {
			conditions.push(eq(schema.user.approved, true));
			conditions.push(eq(schema.user.banned, false));
		} else if (data.status === "pending") {
			conditions.push(eq(schema.user.approved, false));
			conditions.push(eq(schema.user.banned, false));
		} else if (data.status === "banned") {
			conditions.push(eq(schema.user.banned, true));
		}

		if (data.subscriptionStatus === "none") {
			conditions.push(isNull(schema.subscription.id));
		} else if (data.subscriptionStatus !== "all") {
			conditions.push(eq(schema.subscription.status, data.subscriptionStatus));
			// "Ativa" exclui o plano padrão institucional (isDefault) — todo
			// member tem uma subscription "active" nesse plano no bootstrap, antes
			// de assinar de verdade; só os 3 planos pagos contam como ativa.
			if (data.subscriptionStatus === "active") {
				conditions.push(eq(schema.plan.isDefault, false));
			}
		}

		if (data.planId !== "all") {
			conditions.push(eq(schema.plan.id, data.planId));
		}

		const where = and(...conditions);

		const orderBy =
			data.sort === "name_desc"
				? desc(schema.user.name)
				: data.sort === "last_login_desc"
					? desc(schema.user.lastLoginAt)
					: data.sort === "created_desc"
						? desc(schema.user.createdAt)
						: asc(schema.user.name);

		const baseQuery = db
			.select({
				id: schema.user.id,
				name: schema.user.name,
				email: schema.user.email,
				phone: schema.user.phone,
				cpf: schema.user.cpf,
				cnpj: schema.user.cnpj,
				approved: schema.user.approved,
				banned: schema.user.banned,
				referralCode: schema.user.referralCode,
				referredBy: schema.user.referredBy,
				referrerName: referrer.name,
				referrerEmail: referrer.email,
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
			.leftJoin(schema.plan, eq(schema.plan.id, schema.subscription.planId));

		const countQuery = db
			.select({ total: count() })
			.from(schema.user)
			.leftJoin(
				schema.subscription,
				eq(schema.subscription.userId, schema.user.id),
			)
			.leftJoin(schema.plan, eq(schema.plan.id, schema.subscription.planId));

		const [members, [{ total }]] = await Promise.all([
			baseQuery
				.where(where)
				.orderBy(orderBy)
				.limit(data.pageSize)
				.offset((data.page - 1) * data.pageSize),
			countQuery.where(where),
		]);

		return {
			members,
			total,
			pageSize: data.pageSize,
			page: data.page,
		};
	});
