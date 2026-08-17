import { createServerFn } from "@tanstack/react-start";
import { and, count, desc, eq, ilike, or, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { listCommissionsSearchSchema } from "../schemas/commission";

const payer = alias(schema.user, "payer");

export const listCommissions = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("financeiro:read")])
	.validator(listCommissionsSearchSchema)
	.handler(async ({ data }) => {
		const conditions: SQL[] = [];
		if (data.search) {
			conditions.push(
				or(
					ilike(schema.user.name, `%${data.search}%`),
					ilike(payer.name, `%${data.search}%`),
				) as SQL,
			);
		}
		if (data.status !== "all") {
			conditions.push(eq(schema.commission.status, data.status));
		}

		const where = conditions.length > 0 ? and(...conditions) : undefined;

		const baseQuery = db
			.select({
				id: schema.commission.id,
				beneficiaryId: schema.commission.userId,
				beneficiaryName: schema.user.name,
				payerId: schema.commission.payerUserId,
				payerName: payer.name,
				amountInCents: schema.commission.amountInCents,
				level: schema.commission.level,
				status: schema.commission.status,
				availableAt: schema.commission.availableAt,
				paidAt: schema.commission.paidAt,
				createdAt: schema.commission.createdAt,
			})
			.from(schema.commission)
			.innerJoin(schema.user, eq(schema.commission.userId, schema.user.id))
			.innerJoin(payer, eq(schema.commission.payerUserId, payer.id));

		const countQuery = db
			.select({ total: count() })
			.from(schema.commission)
			.innerJoin(schema.user, eq(schema.commission.userId, schema.user.id))
			.innerJoin(payer, eq(schema.commission.payerUserId, payer.id));

		const [commissions, [{ total }]] = await Promise.all([
			baseQuery
				.where(where)
				.orderBy(desc(schema.commission.createdAt))
				.limit(data.pageSize)
				.offset((data.page - 1) * data.pageSize),
			countQuery.where(where),
		]);

		return {
			commissions,
			total,
			pageSize: data.pageSize,
			page: data.page,
		};
	});
