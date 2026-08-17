import { Image } from "@unpic/react";
import { ImagePlus, Loader2, Pencil, X } from "lucide-react";
import { useRef } from "react";
import { Button } from "#/shared/components/ui/button";

interface CoverImageUploaderProps {
	imageUrl: string | null;
	onSelectFile: (file: File) => void;
	onRemove?: () => void;
	isUploading?: boolean;
}

/**
 * Banner grande (21:9) pra capa do serviço — usado tanto na criação (upload
 * fica pendurado até o serviço existir, ver `handleCoverSelect` em
 * `novo/index.tsx`) quanto na edição (upload imediato). Clicar na área vazia
 * ou no botão "Trocar capa" abre o mesmo input de arquivo escondido.
 */
export function CoverImageUploader({
	imageUrl,
	onSelectFile,
	onRemove,
	isUploading,
}: CoverImageUploaderProps) {
	const inputRef = useRef<HTMLInputElement>(null);

	function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
		const file = event.target.files?.[0];
		event.target.value = "";
		if (file) onSelectFile(file);
	}

	return (
		<div className="max-w-full max-h-64.25 group relative aspect-21/9 w-full overflow-hidden rounded-xl border bg-muted">
			<input
				ref={inputRef}
				type="file"
				accept="image/png,image/jpeg,image/webp"
				className="hidden"
				onChange={handleChange}
			/>

			{imageUrl ? (
				<>
					<Image
						width={640}
						height={257}
						src={imageUrl}
						alt="Capa do serviço"
						className="size-full object-cover max-w-160 max-h-64.25"
					/>
					<div className="absolute inset-x-0 bottom-0 flex items-center justify-end gap-2 bg-linear-to-t from-black/70 to-transparent p-3 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
						<Button
							type="button"
							size="sm"
							variant="secondary"
							disabled={isUploading}
							onClick={() => inputRef.current?.click()}
						>
							<Pencil className="size-4" />
							Trocar capa
						</Button>
						{onRemove && (
							<Button
								type="button"
								size="icon"
								variant="secondary"
								disabled={isUploading}
								aria-label="Remover capa"
								onClick={onRemove}
							>
								<X className="size-4" />
							</Button>
						)}
					</div>
				</>
			) : (
				<button
					type="button"
					className="flex size-full flex-col items-center justify-center gap-1.5 text-muted-foreground transition-colors hover:bg-muted/70"
					onClick={() => inputRef.current?.click()}
				>
					<ImagePlus className="size-8" />
					<p className="text-sm font-medium">Adicionar capa</p>
					<p className="text-xs">PNG, JPG ou WEBP — recomendado 640×257</p>
				</button>
			)}

			{isUploading && (
				<div className="absolute inset-0 flex items-center justify-center bg-background/60">
					<Loader2 className="size-6 animate-spin text-muted-foreground" />
				</div>
			)}
		</div>
	);
}
