// Termo só com dígitos/pontuação de documento (ex: "123.456.789-00") vira
// dígitos puros — é como "documento" fica salvo no banco (comparado via
// ilike em list-fichas.ts). Nome e e-mail têm letra, não caem aqui.
export function normalizeSearchTerm(term: string) {
	return /^[\d.\-/]+$/.test(term) ? term.replace(/[.\-/]/g, "") : term;
}
