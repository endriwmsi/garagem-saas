import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { revokeInvitationSchema } from "../schemas/seat";

export const revokeInvitation = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("seats:manage")])
	.validator(revokeInvitationSchema)
	.handler(async ({ data, context }) => {
		await db
			.delete(schema.seatInvitation)
			.where(eq(schema.seatInvitation.id, data.invitationId));

		await logAudit({
			userId: context.user.id,
			action: "seats:revoke_invitation",
			resource: "seat_invitation",
			resourceId: data.invitationId,
		});

		return { success: true as const };
	});
