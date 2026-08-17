import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { invalidateCachedRolePermissions } from "#/core/cache";
import { db, schema } from "#/core/db";
import { deleteRoleSchema } from "../schemas/role";

export const deleteRole = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("seats:manage")])
	.validator(deleteRoleSchema)
	.handler(async ({ data, context }) => {
		const [existing] = await db
			.select({ isSystem: schema.role.isSystem })
			.from(schema.role)
			.where(eq(schema.role.id, data.id))
			.limit(1);

		if (!existing) {
			throw new Error("Role não encontrada.");
		}
		if (existing.isSystem) {
			throw new Error("Roles padrão da instalação não podem ser excluídas.");
		}

		const [seatUsingRole] = await db
			.select({ id: schema.user.id })
			.from(schema.user)
			.where(eq(schema.user.roleId, data.id))
			.limit(1);

		if (seatUsingRole) {
			throw new Error(
				"Existem seats usando esta role — troque a role deles antes de excluir.",
			);
		}

		await db.delete(schema.role).where(eq(schema.role.id, data.id));
		await invalidateCachedRolePermissions(data.id);

		await logAudit({
			userId: context.user.id,
			action: "roles:delete",
			resource: "role",
			resourceId: data.id,
		});

		return { success: true as const };
	});
