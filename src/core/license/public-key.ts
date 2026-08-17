import type { JWK } from "jose";

// Chave pública embarcada no app (seção 3) — verifica a assinatura de
// LICENSE_KEY, nunca a gera. A chave privada correspondente fica só com o
// emissor (fornecedor da plataforma), usada pela ferramenta em
// `scripts/issue-license.ts`, nunca commitada neste repositório.
export const LICENSE_PUBLIC_JWK: JWK = {
	kty: "EC",
	crv: "P-256",
	x: "PjcxIGlghHQq5x2fh_ylAUfmsl38b1CW_gXMw7ObAPA",
	y: "RZG2PDFwutMOqGwhiwPucAe48-s9MHMZodGAvLrfpvY",
	alg: "ES256",
	use: "sig",
};
