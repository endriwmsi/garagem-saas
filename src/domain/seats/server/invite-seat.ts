import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { requireSeatCapacity } from "#/core/license/capacity";
import { requireValidLicense } from "#/core/license/index";
import { seatInviteEmail } from "#/shared/lib/email-templates";
import { requireEnv } from "#/shared/lib/env";
import { sendEmail } from "#/shared/lib/resend";
import { generateToken } from "#/shared/lib/token";
import { inviteSeatSchema } from "../schemas/seat";

const INVITATION_EXPIRES_IN_DAYS = 7;

export const inviteSeat = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("seats:manage")])
	.validator(inviteSeatSchema)
	.handler(async ({ data, context }) => {
		await requireValidLicense();
		await requireSeatCapacity();

		const [role] = await db
			.select({ id: schema.role.id })
			.from(schema.role)
			.where(eq(schema.role.id, data.roleId))
			.limit(1);

		if (!role) {
			throw new Error("Role não encontrada.");
		}

		const token = generateToken();
		const expiresAt = new Date(
			Date.now() + INVITATION_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000,
		);

		const [invitation] = await db
			.insert(schema.seatInvitation)
			.values({
				email: data.email,
				roleId: data.roleId,
				token,
				invitedById: context.user.id,
				expiresAt,
			})
			.returning();

		const inviteUrl = `${requireEnv("BETTER_AUTH_URL")}/convite/${token}`;

		await sendEmail({
			to: data.email,
			...seatInviteEmail({
				url: inviteUrl,
				expiresInDays: INVITATION_EXPIRES_IN_DAYS,
			}),
		});

		await logAudit({
			userId: context.user.id,
			action: "seats:invite",
			resource: "seat_invitation",
			resourceId: invitation.id,
			metadata: { email: data.email, roleId: data.roleId },
		});

		return invitation;
	});
