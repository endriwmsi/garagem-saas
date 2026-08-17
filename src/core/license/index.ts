import { importJWK, jwtVerify } from "jose";
import { requireEnv } from "#/shared/lib/env";
import { LICENSE_PUBLIC_JWK } from "./public-key";
import type { LicensePayload } from "./types";

const GRACE_PERIOD_DAYS = 15;

export interface License extends LicensePayload {
	/** true quando passou do fim do período de graça — mutações bloqueadas. */
	expired: boolean;
	/** true quando venceu mas ainda dentro dos 15 dias de graça. */
	inGracePeriod: boolean;
	graceEndsAt: Date;
}

let cached: License | undefined;

async function decodeAndVerify(): Promise<License> {
	const key = await importJWK(LICENSE_PUBLIC_JWK, "ES256");
	const licenseKey = requireEnv("LICENSE_KEY");

	// Não usamos `exp` do JWT — o vencimento da licença tem carência de 15
	// dias (seção 3), então a expiração é decidida a partir de `expiresAt`
	// do payload, não pela checagem de tempo padrão do jose.
	const { payload } = await jwtVerify<LicensePayload>(licenseKey, key);

	const expiresAt = new Date(payload.expiresAt);
	const graceEndsAt = new Date(
		expiresAt.getTime() + GRACE_PERIOD_DAYS * 24 * 60 * 60 * 1000,
	);
	const now = new Date();

	return {
		...payload,
		expired: now > graceEndsAt,
		inGracePeriod: now > expiresAt && now <= graceEndsAt,
		graceEndsAt,
	};
}

/**
 * Decodifica e valida `LICENSE_KEY` — cacheado por isolate (seção 9.2: "sem
 * custo de rede", reprocessada a cada novo isolate). Lança se a assinatura
 * for inválida ou a variável de ambiente estiver ausente.
 */
export async function getLicense(): Promise<License> {
	if (!cached) {
		cached = await decodeAndVerify();
	}
	return cached;
}

export async function hasFeature(feature: string): Promise<boolean> {
	const license = await getLicense();
	return license.features.includes(feature);
}

/**
 * Guard usado por mutações administrativas e por novos cadastros — depois do
 * período de graça, a licença vencida bloqueia escrita (dados nunca são
 * apagados, só a mutação é recusada).
 */
export async function requireValidLicense(): Promise<License> {
	const license = await getLicense();
	if (license.expired) {
		throw new Error("LICENSE_EXPIRED");
	}
	return license;
}
