import { eq } from "drizzle-orm";
import { db, schema } from "#/core/db";
import type { Transaction } from "#/core/db/transactional";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Gera o código de indicação de 4 caracteres de um member (seção 5.1). Não
 * checa unicidade aqui — o constraint `unique` da coluna `referral_code` é a
 * fonte da verdade; uma colisão (rara, 33^4 combinações) faz o cadastro
 * falhar com um erro claro em vez de duplicar um código silenciosamente.
 */
export function generateReferralCode(): string {
	let code = "";
	for (let i = 0; i < 4; i++) {
		code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
	}
	return code;
}

/**
 * Código de indicação do Owner da instalação — o destino padrão de rede
 * (seção 5.9) sempre que um member perde o upline (exclusão, suspensão por
 * inatividade) ou nunca teve um (cadastro sem `?ref=`/código manual). Nunca
 * fica órfão de rede, sem exceção.
 */
export async function getOwnerReferralCode(
	executor: typeof db | Transaction = db,
): Promise<string | undefined> {
	const [owner] = await executor
		.select({ referralCode: schema.user.referralCode })
		.from(schema.user)
		.where(eq(schema.user.isOwner, true))
		.limit(1);

	return owner?.referralCode;
}
