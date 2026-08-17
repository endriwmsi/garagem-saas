import { z } from "zod";
import { statements } from "#/core/auth/permissions";

const resourceKeys = Object.keys(statements) as Array<keyof typeof statements>;

export const rolePermissionsSchema = z.record(
	z.enum(resourceKeys as [string, ...string[]]),
	z.array(z.string()),
);

export const createRoleSchema = z.object({
	name: z.string().min(2, "Informe o nome da role."),
	description: z.string().optional(),
	permissions: rolePermissionsSchema,
});
export type CreateRoleInput = z.infer<typeof createRoleSchema>;

export const updateRoleSchema = createRoleSchema.extend({
	id: z.string().min(1),
});
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>;

export const deleteRoleSchema = z.object({
	id: z.string().min(1),
});
