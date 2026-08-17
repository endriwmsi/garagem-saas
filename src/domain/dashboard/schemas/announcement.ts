import { z } from "zod";

export const announcementTypeSchema = z.enum([
	"alert",
	"success",
	"class",
	"info",
	"new_service",
]);
export type AnnouncementType = z.infer<typeof announcementTypeSchema>;

export const createAnnouncementSchema = z.object({
	title: z.string().min(2, "Informe o título do aviso."),
	description: z.string().optional(),
	type: announcementTypeSchema,
	active: z.boolean(),
	premiumOnly: z.boolean(),
});
export type CreateAnnouncementInput = z.infer<typeof createAnnouncementSchema>;

export const updateAnnouncementSchema = createAnnouncementSchema.extend({
	id: z.string().min(1),
});
export type UpdateAnnouncementInput = z.infer<typeof updateAnnouncementSchema>;

export const deleteAnnouncementSchema = z.object({ id: z.string().min(1) });
