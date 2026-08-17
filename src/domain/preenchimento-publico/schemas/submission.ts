import { z } from "zod";

export const submitFieldsSchema = z.object({
	token: z.string().min(1),
	fieldValues: z.record(z.string(), z.string()),
});
export type SubmitFieldsInput = z.infer<typeof submitFieldsSchema>;

export const signatureUploadUrlSchema = z.object({
	token: z.string().min(1),
	contentType: z.literal("image/png"),
});

export const submitSignatureSchema = z.object({
	token: z.string().min(1),
	signatureUrl: z.string().url(),
});

export const documentUploadUrlSchema = z.object({
	token: z.string().min(1),
	contentType: z.string().min(1),
	fileName: z.string().min(1),
});

export const confirmDocumentUploadSchema = z.object({
	token: z.string().min(1),
	url: z.string().url(),
	name: z.string().min(1),
	mimeType: z.string().min(1),
	size: z.number().int().min(1),
});

export const completeSubmissionSchema = z.object({ token: z.string().min(1) });
