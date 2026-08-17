import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { setCachedRolePermissions } from "#/core/cache";
import { db, schema } from "#/core/db";
import { requireValidLicense } from "#/core/license/index";
import { updateRoleSchema } from "../schemas/role";

export const updateRole = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("seats:manage")])
	.validator(updateRoleSchema)
	.handler(async ({ data, context }) => {
		await requireValidLicense();

		const [existing] = await db
			.select({ isSystem: schema.role.isSystem })
			.from(schema.role)
			.where(eq(schema.role.id, data.id))
			.limit(1);

		if (!existing) {
			throw new Error("Role não encontrada.");
		}
		if (existing.isSystem) {
			throw new Error("Roles padrão da instalação não podem ser editadas.");
		}

		const [role] = await db
			.update(schema.role)
			.set({
				name: data.name,
				description: data.description,
				permissions: data.permissions,
			})
			.where(eq(schema.role.id, data.id))
			.returning();

		// Write-through (seção 9.3) — o próximo `requirePermission` já lê a
		// permissão nova sem esperar o KV expirar sozinho.
		await setCachedRolePermissions(role.id, role.permissions);

		await logAudit({
			userId: context.user.id,
			action: "roles:update",
			resource: "role",
			resourceId: role.id,
		});

		return role;
	});
