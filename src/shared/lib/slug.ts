/**
 * Gera um slug a partir de um texto livre: minúsculas, sem acentos, espaços
 * e caracteres especiais viram hífen, sem hífen sobrando nas pontas. Usado
 * para derivar `services.slug` do título quando o admin não digita um.
 */
export function slugify(text: string): string {
	return text
		.normalize("NFD")
		.replace(/[̀-ͯ]/g, "") // remove acentos (marcas diacríticas após NFD)
		.toLowerCase()
		.trim()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "");
}

/**
 * Sanitiza o slug enquanto o admin digita: sem acentos, espaço vira hífen,
 * qualquer caractere fora de [a-z0-9-] é descartado. Não colapsa/trima
 * hífens nas pontas (diferente de `slugify`) para não atrapalhar quem ainda
 * está digitando a próxima palavra.
 */
export function sanitizeSlugInput(value: string): string {
	return value
		.normalize("NFD")
		.replace(/[̀-ͯ]/g, "")
		.toLowerCase()
		.replace(/\s+/g, "-")
		.replace(/[^a-z0-9-]/g, "")
		.replace(/-{2,}/g, "-");
}
