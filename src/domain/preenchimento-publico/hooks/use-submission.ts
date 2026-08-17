import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { completeSubmission } from "../server/complete-submission";
import { confirmDocumentUpload } from "../server/confirm-document-upload";
import { getDocumentUploadUrl } from "../server/get-document-upload-url";
import { getSignatureUploadUrl } from "../server/get-signature-upload-url";
import { getSubmission } from "../server/get-submission";
import { submitFields } from "../server/submit-fields";
import { submitSignature } from "../server/submit-signature";

export function useSubmission(token: string) {
	return useQuery({
		queryKey: ["public-submission", token],
		queryFn: () => getSubmission({ data: token }),
		enabled: Boolean(token),
	});
}

export function useSubmitFields(token: string) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (
			data: Omit<Parameters<typeof submitFields>[0]["data"], "token">,
		) => submitFields({ data: { ...data, token } }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["public-submission", token] });
		},
	});
}

export function useSignatureUpload(token: string) {
	const queryClient = useQueryClient();

	async function uploadSignature(pngBlob: Blob): Promise<void> {
		const { uploadUrl, publicUrl } = await getSignatureUploadUrl({
			data: { token, contentType: "image/png" },
		});
		await fetch(uploadUrl, {
			method: "PUT",
			headers: { "content-type": "image/png" },
			body: pngBlob,
		});
		await submitSignature({ data: { token, signatureUrl: publicUrl } });
		queryClient.invalidateQueries({ queryKey: ["public-submission", token] });
	}

	return useMutation({ mutationFn: uploadSignature });
}

export function useDocumentUpload(token: string) {
	const queryClient = useQueryClient();

	async function uploadDocument(file: File): Promise<void> {
		const { uploadUrl, publicUrl } = await getDocumentUploadUrl({
			data: { token, contentType: file.type, fileName: file.name },
		});
		await fetch(uploadUrl, {
			method: "PUT",
			headers: { "content-type": file.type },
			body: file,
		});
		await confirmDocumentUpload({
			data: {
				token,
				url: publicUrl,
				name: file.name,
				mimeType: file.type,
				size: file.size,
			},
		});
		queryClient.invalidateQueries({ queryKey: ["public-submission", token] });
	}

	return useMutation({ mutationFn: uploadDocument });
}

export function useCompleteSubmission(token: string) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: () => completeSubmission({ data: { token } }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["public-submission", token] });
		},
	});
}
