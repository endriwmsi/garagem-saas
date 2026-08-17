import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createAdBanner } from "../server/create-ad-banner";
import { deleteAdBanner } from "../server/delete-ad-banner";
import { getAdBannerUploadUrl } from "../server/get-ad-banner-upload-url";
import { getActiveAdBanners, listAdBanners } from "../server/get-ad-banners";
import { updateAdBanner } from "../server/update-ad-banner";

export function useActiveAdBanners(options?: { enabled?: boolean }) {
	return useQuery({
		queryKey: ["ad-banners", "active"],
		queryFn: () => getActiveAdBanners(),
		enabled: options?.enabled,
	});
}

export function useAdBanners(options?: { enabled?: boolean }) {
	return useQuery({
		queryKey: ["ad-banners", "all"],
		queryFn: () => listAdBanners(),
		enabled: options?.enabled,
	});
}

// Só presigned URL + PUT no S3 — não grava nada no banco (create/update fazem
// isso depois, com a `publicUrl` retornada aqui). Necessário porque na
// criação o banner ainda não existe.
export function useUploadAdBannerImage() {
	return useMutation({
		mutationFn: async ({
			bannerId,
			kind,
			file,
		}: {
			bannerId?: string;
			kind: "desktop" | "mobile";
			file: File;
		}) => {
			const contentType = file.type as
				| "image/png"
				| "image/jpeg"
				| "image/webp";
			const { uploadUrl, publicUrl } = await getAdBannerUploadUrl({
				data: { bannerId, kind, contentType },
			});

			const uploadResponse = await fetch(uploadUrl, {
				method: "PUT",
				headers: { "content-type": contentType },
				body: file,
			});

			if (!uploadResponse.ok) {
				throw new Error("Falha ao enviar a imagem.");
			}

			return publicUrl;
		},
	});
}

function invalidateAdBanners(queryClient: ReturnType<typeof useQueryClient>) {
	queryClient.invalidateQueries({ queryKey: ["ad-banners"] });
}

export function useCreateAdBanner() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof createAdBanner>[0]["data"]) =>
			createAdBanner({ data }),
		onSuccess: () => invalidateAdBanners(queryClient),
	});
}

export function useUpdateAdBanner() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof updateAdBanner>[0]["data"]) =>
			updateAdBanner({ data }),
		onSuccess: () => invalidateAdBanners(queryClient),
	});
}

export function useDeleteAdBanner() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => deleteAdBanner({ data: { id } }),
		onSuccess: () => invalidateAdBanners(queryClient),
	});
}
