import { createServerFn } from "@tanstack/react-start";
import { and, asc, desc, eq, gt, isNull } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const listSeats = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("seats:read")])
	.handler(async () => {
		const seats = await db
			.select({
				id: schema.user.id,
				name: schema.user.name,
				email: schema.user.email,
				isOwner: schema.user.isOwner,
				banned: schema.user.banned,
				roleId: schema.user.roleId,
				roleName: schema.role.name,
				funcionarioId: schema.funcionario.id,
				salarioFixoCentavos: schema.funcionario.salarioFixoCentavos,
				valorHoraCentavos: schema.funcionario.valorHoraCentavos,
				createdAt: schema.user.createdAt,
			})
			.from(schema.user)
			.leftJoin(schema.role, eq(schema.user.roleId, schema.role.id))
			.leftJoin(
				schema.funcionario,
				eq(schema.funcionario.userId, schema.user.id),
			)
			.where(eq(schema.user.accountType, "seat"))
			.orderBy(asc(schema.user.createdAt));

		const pendingInvitations = await db
			.select({
				id: schema.seatInvitation.id,
				email: schema.seatInvitation.email,
				roleId: schema.seatInvitation.roleId,
				roleName: schema.role.name,
				expiresAt: schema.seatInvitation.expiresAt,
				createdAt: schema.seatInvitation.createdAt,
			})
			.from(schema.seatInvitation)
			.innerJoin(schema.role, eq(schema.seatInvitation.roleId, schema.role.id))
			.where(
				and(
					isNull(schema.seatInvitation.acceptedAt),
					gt(schema.seatInvitation.expiresAt, new Date()),
				),
			)
			.orderBy(desc(schema.seatInvitation.createdAt));

		return { seats, pendingInvitations };
	});
