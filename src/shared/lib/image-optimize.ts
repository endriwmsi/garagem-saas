interface OptimizeImageOptions {
	maxWidth?: number;
	maxHeight?: number;
	quality?: number;
}

const DEFAULT_QUALITY = 0.82;

/**
 * Recodifica a imagem em WebP no client antes do upload direto pro S3 (o
 * arquivo nunca passa pelo Worker — mesmo padrão de `createPresignedUploadUrl`).
 * Reduz peso mantendo qualidade visual e padroniza o formato armazenado,
 * mesmo quando a imagem já chega em WebP (recompressão). Se o resultado não
 * ficar menor (raro — ex.: PNG com poucas cores já bem comprimido) ou se a
 * decodificação falhar (formato exótico, browser sem suporte), devolve o
 * arquivo original em vez de travar o upload.
 */
export async function optimizeImageFile(
	file: File,
	{
		maxWidth = 2000,
		maxHeight = 2000,
		quality = DEFAULT_QUALITY,
	}: OptimizeImageOptions = {},
): Promise<File> {
	if (!file.type.startsWith("image/")) return file;

	try {
		const bitmap = await createImageBitmap(file);
		const scale = Math.min(
			1,
			maxWidth / bitmap.width,
			maxHeight / bitmap.height,
		);
		const width = Math.round(bitmap.width * scale);
		const height = Math.round(bitmap.height * scale);

		const canvas = document.createElement("canvas");
		canvas.width = width;
		canvas.height = height;
		const ctx = canvas.getContext("2d");
		if (!ctx) {
			bitmap.close();
			return file;
		}
		ctx.drawImage(bitmap, 0, 0, width, height);
		bitmap.close();

		const blob = await new Promise<Blob | null>((resolve) =>
			canvas.toBlob(resolve, "image/webp", quality),
		);
		if (!blob || blob.size >= file.size) return file;

		const name = `${file.name.replace(/\.[^./\\]+$/, "")}.webp`;
		return new File([blob], name, { type: "image/webp" });
	} catch {
		return file;
	}
}
