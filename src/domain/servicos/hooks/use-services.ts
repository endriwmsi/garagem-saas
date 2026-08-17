import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createService } from "../server/create-service";
import { deleteService } from "../server/delete-service";
import {
	getDocumentTemplateUploadUrl,
	removeDocumentTemplate,
	setDocumentTemplate,
} from "../server/document-template";
import {
	getCoverUploadUrl,
	setServiceCoverImage,
} from "../server/get-cover-upload-url";
import { getService } from "../server/get-service";
import {
	getServiceForRequest,
	listActiveServices,
} from "../server/list-active-services";
import { listServices } from "../server/list-services";
import { reorderFields } from "../server/reorder-fields";
import { reorderServices } from "../server/reorder-services";
import {
	getSignatureTemplateUploadUrl,
	removeSignatureTemplate,
	setDocumentPositions,
	setSignatureTemplate,
} from "../server/signature-template";
import { toggleServiceActive } from "../server/toggle-service-active";
import { updateService } from "../server/update-service";

export function useServices() {
	return useQuery({
		queryKey: ["services"],
		queryFn: () => listServices(),
	});
}

export function useService(id: string | undefined) {
	return useQuery({
		queryKey: ["services", id],
		queryFn: () => getService({ data: id as string }),
		enabled: Boolean(id),
	});
}

export function useCreateService() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof createService>[0]["data"]) =>
			createService({ data }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["services"] }),
	});
}

export function useUpdateService() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof updateService>[0]["data"]) =>
			updateService({ data }),
		onSuccess: (_result, variables) => {
			queryClient.invalidateQueries({ queryKey: ["services"] });
			queryClient.invalidateQueries({ queryKey: ["services", variables.id] });
		},
	});
}

export function useToggleServiceActive() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: { id: string; isActive: boolean }) =>
			toggleServiceActive({ data }),
		onSuccess: (_result, variables) => {
			queryClient.invalidateQueries({ queryKey: ["services"] });
			queryClient.invalidateQueries({ queryKey: ["services", variables.id] });
		},
	});
}

export function useDeleteService() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => deleteService({ data: { id } }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["services"] }),
	});
}

export function useReorderServices() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (order: Array<{ id: string; order: number }>) =>
			reorderServices({ data: { order } }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["services"] }),
	});
}

export function useReorderFields() {
	return useMutation({
		mutationFn: (order: Array<{ id: string; order: number }>) =>
			reorderFields({ data: { order } }),
	});
}

export function useActiveServices() {
	return useQuery({
		queryKey: ["services", "active"],
		queryFn: () => listActiveServices(),
	});
}

export function useServiceForRequest(id: string | undefined) {
	return useQuery({
		queryKey: ["services", "for-request", id],
		queryFn: () => getServiceForRequest({ data: id as string }),
		enabled: Boolean(id),
	});
}

export function useUploadCoverImage() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async ({
			serviceId,
			file,
		}: {
			serviceId: string;
			file: File;
		}) => {
			const contentType = file.type as
				| "image/png"
				| "image/jpeg"
				| "image/webp";
			const { uploadUrl, publicUrl } = await getCoverUploadUrl({
				data: { serviceId, contentType },
			});

			const uploadResponse = await fetch(uploadUrl, {
				method: "PUT",
				headers: { "content-type": contentType },
				body: file,
			});

			if (!uploadResponse.ok) {
				throw new Error("Falha ao enviar a imagem.");
			}

			return setServiceCoverImage({
				data: { serviceId, coverImageUrl: publicUrl },
			});
		},
		onSuccess: (_result, variables) => {
			queryClient.invalidateQueries({ queryKey: ["services"] });
			queryClient.invalidateQueries({
				queryKey: ["services", variables.serviceId],
			});
		},
	});
}

function invalidateService(
	queryClient: ReturnType<typeof useQueryClient>,
	serviceId: string,
) {
	queryClient.invalidateQueries({ queryKey: ["services"] });
	queryClient.invalidateQueries({ queryKey: ["services", serviceId] });
}

export function useUploadSignatureTemplate() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async ({
			serviceId,
			file,
		}: {
			serviceId: string;
			file: File;
		}) => {
			const { uploadUrl, publicUrl } = await getSignatureTemplateUploadUrl({
				data: { serviceId },
			});

			const uploadResponse = await fetch(uploadUrl, {
				method: "PUT",
				headers: { "content-type": "application/pdf" },
				body: file,
			});

			if (!uploadResponse.ok) {
				throw new Error("Falha ao enviar o documento.");
			}

			return setSignatureTemplate({
				data: { serviceId, signatureTemplateUrl: publicUrl },
			});
		},
		onSuccess: (_result, variables) =>
			invalidateService(queryClient, variables.serviceId),
	});
}

export function useSetDocumentPositions() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof setDocumentPositions>[0]["data"]) =>
			setDocumentPositions({ data }),
		onSuccess: (_result, variables) =>
			invalidateService(queryClient, variables.serviceId),
	});
}

export function useRemoveSignatureTemplate() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (serviceId: string) =>
			removeSignatureTemplate({ data: { serviceId } }),
		onSuccess: (_result, serviceId) =>
			invalidateService(queryClient, serviceId),
	});
}

export function useUploadDocumentTemplate() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async ({
			serviceId,
			file,
		}: {
			serviceId: string;
			file: File;
		}) => {
			const { uploadUrl, publicUrl } = await getDocumentTemplateUploadUrl({
				data: { serviceId },
			});

			const uploadResponse = await fetch(uploadUrl, {
				method: "PUT",
				headers: { "content-type": "application/pdf" },
				body: file,
			});

			if (!uploadResponse.ok) {
				throw new Error("Falha ao enviar o documento.");
			}

			return setDocumentTemplate({
				data: { serviceId, documentTemplateUrl: publicUrl },
			});
		},
		onSuccess: (_result, variables) =>
			invalidateService(queryClient, variables.serviceId),
	});
}

export function useRemoveDocumentTemplate() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (serviceId: string) =>
			removeDocumentTemplate({ data: { serviceId } }),
		onSuccess: (_result, serviceId) =>
			invalidateService(queryClient, serviceId),
	});
}
