import { createServerFn } from "@tanstack/react-start";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { setCachedRolePermissions } from "#/core/cache";
import { db, schema } from "#/core/db";
import { requireValidLicense } from "#/core/license/index";
import { createRoleSchema } from "../schemas/role";

export const createRole = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("seats:manage")])
	.validator(createRoleSchema)
	.handler(async ({ data, context }) => {
		await requireValidLicense();

		const [role] = await db
			.insert(schema.role)
			.values({
				name: data.name,
				description: data.description,
				permissions: data.permissions,
				isSystem: false,
			})
			.returning();

		await setCachedRolePermissions(role.id, role.permissions);

		await logAudit({
			userId: context.user.id,
			action: "roles:create",
			resource: "role",
			resourceId: role.id,
		});

		return role;
	});
