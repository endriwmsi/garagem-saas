import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { authClient } from "#/core/auth/client";
import { deleteAvatar } from "../server/delete-avatar";
import { getAvatarUploadUrl } from "../server/get-avatar-upload-url";
import { setAvatar } from "../server/set-avatar";
import { updateProfile } from "../server/update-profile";

export function useUpdateProfile() {
	return useMutation({
		mutationFn: (data: Parameters<typeof updateProfile>[0]["data"]) =>
			updateProfile({ data }),
	});
}

export function useUploadAvatar() {
	const queryClient = useQueryClient();
	const router = useRouter();

	async function uploadAvatar(file: File): Promise<string> {
		const { uploadUrl, publicUrl } = await getAvatarUploadUrl({
			data: {
				contentType: file.type as "image/png" | "image/jpeg" | "image/webp",
			},
		});
		await fetch(uploadUrl, {
			method: "PUT",
			headers: { "content-type": file.type },
			body: file,
		});
		await setAvatar({ data: { imageUrl: publicUrl } });
		await authClient.getSession({ query: { disableCookieCache: true } });
		queryClient.invalidateQueries();
		// `user.image` vem do `beforeLoad` da rota `(dashboard)` (contexto de
		// router, não query) — sem isso o avatar só atualiza num F5 manual.
		await router.invalidate();
		return publicUrl;
	}

	return useMutation({ mutationFn: uploadAvatar });
}

export function useDeleteAvatar() {
	const queryClient = useQueryClient();
	const router = useRouter();
	return useMutation({
		mutationFn: () => deleteAvatar(),
		onSuccess: async () => {
			await authClient.getSession({ query: { disableCookieCache: true } });
			queryClient.invalidateQueries();
			await router.invalidate();
		},
	});
}
