import { z } from "zod";

export const changelogSchema = z.object({
	title: z.string().min(2, "Informe um título."),
	slug: z
		.string()
		.regex(/^[a-z0-9-]*$/, "Use apenas letras minúsculas, números e hífen.")
		.optional(),
	summary: z.string().optional(),
	content: z.string().min(1, "Informe o conteúdo."),
	published: z.boolean(),
});
export type ChangelogInput = z.infer<typeof changelogSchema>;

export const updateChangelogSchema = changelogSchema.extend({
	id: z.string().min(1),
});
export const deleteChangelogSchema = z.object({ id: z.string().min(1) });
