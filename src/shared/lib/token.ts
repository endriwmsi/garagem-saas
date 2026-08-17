/**
 * Token aleatório e não-adivinhável para links de uso único (convite de
 * seat, link público de preenchimento, redefinição de senha customizada...).
 * Usa a Web Crypto API global, disponível nativamente no runtime do Worker.
 */
export function generateToken(bytes = 32): string {
	const array = new Uint8Array(bytes);
	crypto.getRandomValues(array);
	return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join(
		"",
	);
}
