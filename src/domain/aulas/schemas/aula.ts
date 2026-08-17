import { z } from "zod";
import { extractYoutubeId } from "../lib/youtube";

export const createAulaSchema = z.object({
	title: z.string().min(2, "Informe o título do vídeo."),
	youtubeUrl: z
		.string()
		.min(1, "Informe o link do vídeo.")
		.refine((url) => extractYoutubeId(url) !== null, {
			message: "Link do YouTube inválido.",
		}),
	description: z.string().optional(),
	order: z.number().int().min(0),
	active: z.boolean(),
	seatOnly: z.boolean(),
});
export type CreateAulaInput = z.infer<typeof createAulaSchema>;

export const updateAulaSchema = createAulaSchema.extend({
	id: z.string().min(1),
});
export type UpdateAulaInput = z.infer<typeof updateAulaSchema>;

export const deleteAulaSchema = z.object({ id: z.string().min(1) });
