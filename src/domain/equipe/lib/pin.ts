// Hash do PIN do painel de mecânicos (kiosk) — identificação de quem está
// operando o computador compartilhado, não segurança de conta. `crypto.subtle`
// (Web Crypto), não `node:crypto` — não roda de verdade no runtime do Worker
// mesmo com `nodejs_compat` (mesmo motivo de `shared/lib/gateway-credentials.ts`).
const PBKDF2_ITERATIONS = 100_000;
const SALT_BYTES = 16;

function toHex(bytes: ArrayBuffer | Uint8Array): string {
	return Array.from(new Uint8Array(bytes as ArrayBuffer))
		.map((b) => b.toString(16).padStart(2, "0"))
		.join("");
}

function fromHex(hex: string): Uint8Array {
	const bytes = new Uint8Array(hex.length / 2);
	for (let i = 0; i < bytes.length; i++) {
		bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
	}
	return bytes;
}

// TS tipa alguns `Uint8Array` como `Uint8Array<ArrayBufferLike>`, que não
// bate estruturalmente com `BufferSource` — os buffers aqui são sempre
// `ArrayBuffer` de verdade em runtime, só o tipo é mais largo do que precisa
// (mesmo ajuste de `shared/lib/gateway-credentials.ts`).
function toBufferSource(bytes: Uint8Array): BufferSource {
	return bytes as BufferSource;
}

async function derive(pin: string, salt: Uint8Array): Promise<string> {
	const keyMaterial = await crypto.subtle.importKey(
		"raw",
		toBufferSource(new TextEncoder().encode(pin)),
		"PBKDF2",
		false,
		["deriveBits"],
	);
	const derived = await crypto.subtle.deriveBits(
		{
			name: "PBKDF2",
			salt: toBufferSource(salt),
			iterations: PBKDF2_ITERATIONS,
			hash: "SHA-256",
		},
		keyMaterial,
		256,
	);
	return toHex(derived);
}

export async function hashPin(pin: string): Promise<string> {
	const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
	const derived = await derive(pin, salt);
	return `${toHex(salt)}:${derived}`;
}

export async function verifyPin(pin: string, hash: string): Promise<boolean> {
	const [saltHex, derivedHex] = hash.split(":");
	if (!saltHex || !derivedHex) return false;
	const derived = await derive(pin, fromHex(saltHex));
	return derived === derivedHex;
}
