import { zodResolver } from "@hookform/resolvers/zod";
import { IconPhoto } from "@tabler/icons-react";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
	useCreateAdBanner,
	useUpdateAdBanner,
	useUploadAdBannerImage,
} from "#/domain/dashboard/hooks/use-ad-banners";
import {
	type AdBannerFormInput,
	adBannerFileSchema,
	adBannerFormSchema,
} from "#/domain/dashboard/schemas/ad-banner";
import { Button } from "#/shared/components/ui/button";
import { Checkbox } from "#/shared/components/ui/checkbox";
import {
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "#/shared/components/ui/dialog";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "#/shared/components/ui/form";
import { Input } from "#/shared/components/ui/input";
import { optimizeImageFile } from "#/shared/lib/image-optimize";
import type { AdBannerRow } from "./ad-banners-card";

function ImagePicker({
	label,
	hint,
	previewUrl,
	onPick,
}: {
	label: string;
	hint: string;
	previewUrl: string | null;
	onPick: (file: File) => void;
}) {
	const inputRef = useRef<HTMLInputElement>(null);

	return (
		<div className="space-y-2">
			<span className="text-sm font-medium leading-none">{label}</span>
			<button
				type="button"
				onClick={() => inputRef.current?.click()}
				className="min-h-32 group relative flex aspect-1440/160 w-full items-center justify-center overflow-hidden rounded-lg border border-dashed bg-muted/30 hover:bg-muted/50"
			>
				{previewUrl ? (
					<img
						src={previewUrl}
						alt={label}
						className="h-full w-full object-cover"
					/>
				) : (
					<div className="flex flex-col items-center gap-1 text-muted-foreground">
						<IconPhoto className="size-6" />
						<span className="text-xs">Selecionar imagem</span>
					</div>
				)}
				<div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
					<span className="text-xs font-medium text-white">Trocar</span>
				</div>
			</button>
			<p className="text-xs text-muted-foreground">{hint}</p>
			<input
				ref={inputRef}
				type="file"
				accept="image/png,image/jpeg,image/webp"
				className="hidden"
				onChange={(event) => {
					const file = event.target.files?.[0];
					event.target.value = "";
					if (!file) return;
					const parsed = adBannerFileSchema.safeParse(file);
					if (!parsed.success) {
						toast.error(parsed.error.issues[0].message);
						return;
					}
					onPick(file);
				}}
			/>
		</div>
	);
}

export function AdBannerForm({
	banner,
	onDone,
}: {
	banner?: AdBannerRow;
	onDone: () => void;
}) {
	const createAdBanner = useCreateAdBanner();
	const updateAdBanner = useUpdateAdBanner();
	const uploadImage = useUploadAdBannerImage();
	const isEditing = !!banner;
	const isSubmitting =
		createAdBanner.isPending ||
		updateAdBanner.isPending ||
		uploadImage.isPending;

	const [desktopFile, setDesktopFile] = useState<File | null>(null);
	const [mobileFile, setMobileFile] = useState<File | null>(null);
	const [desktopPreview, setDesktopPreview] = useState<string | null>(
		banner?.desktopImageUrl ?? null,
	);
	const [mobilePreview, setMobilePreview] = useState<string | null>(
		banner?.mobileImageUrl ?? null,
	);

	const form = useForm<AdBannerFormInput>({
		resolver: zodResolver(adBannerFormSchema),
		defaultValues: {
			alt: banner?.alt ?? "",
			href: banner?.href ?? "",
			active: banner?.active ?? true,
			order: banner?.order ?? 0,
		},
	});

	function pickDesktop(file: File) {
		setDesktopFile(file);
		setDesktopPreview(URL.createObjectURL(file));
	}

	function pickMobile(file: File) {
		setMobileFile(file);
		setMobilePreview(URL.createObjectURL(file));
	}

	async function onSubmit(values: AdBannerFormInput) {
		if (!isEditing && (!desktopFile || !mobileFile)) {
			toast.error("Selecione a imagem para desktop e para mobile.");
			return;
		}

		try {
			const desktopImageUrl = desktopFile
				? await uploadAndOptimize(desktopFile, banner?.id, "desktop")
				: banner?.desktopImageUrl;
			const mobileImageUrl = mobileFile
				? await uploadAndOptimize(mobileFile, banner?.id, "mobile")
				: banner?.mobileImageUrl;

			if (!desktopImageUrl || !mobileImageUrl) {
				throw new Error("Falha ao enviar as imagens.");
			}

			if (banner) {
				await updateAdBanner.mutateAsync({
					...values,
					id: banner.id,
					desktopImageUrl,
					mobileImageUrl,
				});
				toast.success("Banner atualizado.");
			} else {
				await createAdBanner.mutateAsync({
					...values,
					desktopImageUrl,
					mobileImageUrl,
				});
				toast.success("Banner publicado.");
			}
			form.reset();
			onDone();
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao salvar o banner.",
			);
		}
	}

	async function uploadAndOptimize(
		file: File,
		bannerId: string | undefined,
		kind: "desktop" | "mobile",
	) {
		const optimized = await optimizeImageFile(file, {
			maxWidth: kind === "desktop" ? 1600 : 1200,
			maxHeight: kind === "desktop" ? 500 : 900,
			quality: 0.82,
		});
		return uploadImage.mutateAsync({ bannerId, kind, file: optimized });
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
				<DialogHeader>
					<DialogTitle>
						{isEditing ? "Editar banner" : "Novo banner"}
					</DialogTitle>
				</DialogHeader>

				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
					<ImagePicker
						label="Imagem desktop"
						hint="Recomendado: 1440x160px."
						previewUrl={desktopPreview}
						onPick={pickDesktop}
					/>
					<ImagePicker
						label="Imagem mobile"
						hint="Recomendado: 640x257px."
						previewUrl={mobilePreview}
						onPick={pickMobile}
					/>
				</div>

				<FormField
					control={form.control}
					name="alt"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Texto alternativo</FormLabel>
							<FormControl>
								<Input placeholder="Ex.: Promoção de julho" {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<FormField
					control={form.control}
					name="href"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Link (opcional)</FormLabel>
							<FormControl>
								<Input placeholder="https://..." {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<div className="flex items-center gap-6">
					<FormField
						control={form.control}
						name="order"
						render={({ field }) => (
							<FormItem className="w-24">
								<FormLabel>Ordem</FormLabel>
								<FormControl>
									<Input
										type="number"
										{...field}
										onChange={(event) =>
											field.onChange(Number(event.target.value))
										}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
					<FormField
						control={form.control}
						name="active"
						render={({ field }) => (
							<div className="flex items-center gap-2 text-sm">
								<Checkbox
									id="ad-banner-active"
									checked={field.value}
									onCheckedChange={field.onChange}
								/>
								<label htmlFor="ad-banner-active">Ativo</label>
							</div>
						)}
					/>
				</div>

				<DialogFooter>
					<Button type="submit" disabled={isSubmitting}>
						{isEditing ? "Salvar" : "Publicar"}
					</Button>
				</DialogFooter>
			</form>
		</Form>
	);
}
