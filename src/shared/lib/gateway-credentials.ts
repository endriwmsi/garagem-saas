import { requireEnv } from "./env";

// Cifra as credenciais de gateway de pagamento (`payment_gateway_config.
// credentialsCiphertext`) antes de gravar no banco. Usa `crypto.subtle`
// (Web Crypto), não `node:crypto` — o runtime do Worker não roda
// `node:crypto` de verdade mesmo com `nodejs_compat` (ver o comentário em
// `shared/lib/webpush.ts`, mesmo motivo de já termos abandonado um pacote
// que dependia dele ali).
const ALGORITHM = "AES-GCM";
const IV_BYTES = 12;

function bytesToBase64(bytes: Uint8Array): string {
	let binary = "";
	const chunkSize = 0x8000;
	for (let i = 0; i < bytes.length; i += chunkSize) {
		binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
	}
	return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
	const binary = atob(base64);
	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i++) {
		bytes[i] = binary.charCodeAt(i);
	}
	return bytes;
}

// TS tipa `Uint8Array.prototype.subarray`/algumas construções como
// `Uint8Array<ArrayBufferLike>`, que não bate estruturalmente com
// `BufferSource` (que exige `ArrayBufferView<ArrayBuffer>`) — os buffers
// aqui são sempre `ArrayBuffer` de verdade em runtime (nunca
// `SharedArrayBuffer`), só o tipo é mais largo do que precisa.
function toBufferSource(bytes: Uint8Array): BufferSource {
	return bytes as BufferSource;
}

async function getKey(): Promise<CryptoKey> {
	const rawKey = base64ToBytes(requireEnv("GATEWAY_CREDENTIALS_KEY"));
	if (rawKey.length !== 32) {
		throw new Error(
			"GATEWAY_CREDENTIALS_KEY precisa ser 32 bytes (base64) para AES-256-GCM.",
		);
	}
	return crypto.subtle.importKey(
		"raw",
		toBufferSource(rawKey),
		ALGORITHM,
		false,
		["encrypt", "decrypt"],
	);
}

/**
 * Cifra um objeto de credenciais (shape específico do provider — ver
 * `domain/gateways/lib/types.ts`) para gravar em
 * `payment_gateway_config.credentialsCiphertext`. IV aleatório por chamada,
 * prefixado ao ciphertext (que já inclui o auth tag do GCM), tudo em base64.
 */
export async function encryptCredentials(data: unknown): Promise<string> {
	const key = await getKey();
	const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
	const plaintext = new TextEncoder().encode(JSON.stringify(data));

	const ciphertext = await crypto.subtle.encrypt(
		{ name: ALGORITHM, iv: toBufferSource(iv) },
		key,
		toBufferSource(plaintext),
	);

	const combined = new Uint8Array(iv.length + ciphertext.byteLength);
	combined.set(iv, 0);
	combined.set(new Uint8Array(ciphertext), iv.length);
	return bytesToBase64(combined);
}

export async function decryptCredentials<T>(ciphertext: string): Promise<T> {
	const key = await getKey();
	const combined = base64ToBytes(ciphertext);
	const iv = combined.subarray(0, IV_BYTES);
	const encrypted = combined.subarray(IV_BYTES);

	const plaintext = await crypto.subtle.decrypt(
		{ name: ALGORITHM, iv: toBufferSource(iv) },
		key,
		toBufferSource(encrypted),
	);

	return JSON.parse(new TextDecoder().decode(plaintext)) as T;
}
