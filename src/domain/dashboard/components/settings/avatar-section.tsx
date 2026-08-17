import { Image } from "@unpic/react";
import { Camera, X } from "lucide-react";
import { useRef } from "react";
import { toast } from "sonner";
import {
	useDeleteAvatar,
	useUploadAvatar,
} from "#/domain/settings/hooks/use-settings";
import { avatarFileSchema } from "#/domain/settings/schemas/settings";
import { optimizeImageFile } from "#/shared/lib/image-optimize";

interface AvatarSectionProps {
	currentImage: string | null;
	userName: string;
}

// Upload direto pro S3 via URL pré-assinada (mesmo padrão da capa de
// serviço/assinatura/documentos do envio) — o arquivo não passa pelo Worker.
export function AvatarSection({ currentImage, userName }: AvatarSectionProps) {
	const uploadAvatar = useUploadAvatar();
	const deleteAvatar = useDeleteAvatar();
	const fileInputRef = useRef<HTMLInputElement>(null);
	const isPending = uploadAvatar.isPending || deleteAvatar.isPending;

	const initials = userName
		.split(" ")
		.map((n) => n[0])
		.slice(0, 2)
		.join("")
		.toUpperCase();

	async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
		const file = event.target.files?.[0];
		event.target.value = "";
		if (!file) return;

		const parsed = avatarFileSchema.safeParse(file);
		if (!parsed.success) {
			toast.error(parsed.error.issues[0].message);
			return;
		}

		try {
			const optimized = await optimizeImageFile(file, {
				maxWidth: 512,
				maxHeight: 512,
				quality: 0.85,
			});
			await uploadAvatar.mutateAsync(optimized);
			toast.success("Foto atualizada.");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao enviar a foto.",
			);
		}
	}

	async function handleDelete() {
		try {
			await deleteAvatar.mutateAsync();
			toast.success("Foto removida.");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao remover a foto.",
			);
		}
	}

	return (
		<div className="group relative h-32 w-32">
			<div className="relative h-32 w-32 overflow-hidden rounded-full border-4 border-background bg-muted shadow-lg">
				{currentImage ? (
					<Image
						src={currentImage}
						alt={userName}
						width={128}
						height={128}
						className="object-cover object-center"
					/>
				) : (
					<div className="flex h-full w-full items-center justify-center">
						<span className="text-xl font-bold text-muted-foreground">
							{initials}
						</span>
					</div>
				)}
				<button
					type="button"
					onClick={() => fileInputRef.current?.click()}
					disabled={isPending}
					className="absolute inset-0 flex cursor-pointer items-center justify-center rounded-full bg-black/50 opacity-0 transition-opacity group-hover:opacity-100 disabled:cursor-not-allowed"
				>
					<Camera className="h-5 w-5 text-white" />
				</button>
			</div>

			{currentImage && !isPending && (
				<button
					type="button"
					onClick={handleDelete}
					className="-top-0.5 -right-0.5 absolute flex h-5 w-5 items-center justify-center rounded-full bg-destructive opacity-0 transition-opacity group-hover:opacity-100"
				>
					<X className="h-2.5 w-2.5 text-destructive-foreground" />
				</button>
			)}

			<input
				ref={fileInputRef}
				type="file"
				accept="image/png,image/jpeg,image/webp"
				onChange={handleFileChange}
				className="hidden"
				disabled={isPending}
			/>
		</div>
	);
}
