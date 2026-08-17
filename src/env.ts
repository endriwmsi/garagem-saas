import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export const env = createEnv({
	server: {
		DATABASE_URL: z.url(),
		BETTER_AUTH_URL: z.url(),
		BETTER_AUTH_SECRET: z.string(),
		LICENSE_KEY: z.string(),

		// Chave simétrica (32 bytes, base64) usada por
		// `shared/lib/gateway-credentials.ts` pra cifrar (AES-256-GCM) as
		// credenciais de gateway de pagamento salvas em
		// `payment_gateway_config.credentialsCiphertext` — cada instalação gera
		// a própria (ex.: `openssl rand -base64 32`). O provider ativo (Woovi,
		// Asaas, ...) e suas chaves não moram mais em env var, ficam
		// configuráveis pela tela `/integracoes`.
		GATEWAY_CREDENTIALS_KEY: z.string(),

		// Armazenamento de arquivos (S3-compatível, via aws4fetch).
		S3_BUCKET: z.string(),
		S3_REGION: z.string(),
		S3_ACCESS_KEY_ID: z.string(),
		S3_SECRET_ACCESS_KEY: z.string(),

		// E-mail transacional (Resend).
		RESEND_API_KEY: z.string(),
		RESEND_FROM_EMAIL: z.string(),

		// Web Push (VAPID) — notificações push do PWA.
		VAPID_PUBLIC_KEY: z.string(),
		VAPID_PRIVATE_KEY: z.string(),
		VAPID_SUBJECT: z.string(),
	},

	/**
	 * The prefix that client-side variables must have. This is enforced both at
	 * a type-level and at runtime.
	 */
	clientPrefix: "VITE_",

	client: {
		VITE_APP_TITLE: z.string().min(1).optional(),
		VITE_ADMIN_WHATSAPP_NUMBER: z.string().min(1).optional(),
		VITE_SENTRY_DSN: z.string().min(1).optional(),
	},

	/**
	 * What object holds the environment variables at runtime. This is usually
	 * `process.env` or `import.meta.env`.
	 */
	runtimeEnv: import.meta.env,

	/**
	 * By default, this library will feed the environment variables directly to
	 * the Zod validator.
	 *
	 * This means that if you have an empty string for a value that is supposed
	 * to be a number (e.g. `PORT=` in a ".env" file), Zod will incorrectly flag
	 * it as a type mismatch violation. Additionally, if you have an empty string
	 * for a value that is supposed to be a string with a default value (e.g.
	 * `DOMAIN=` in an ".env" file), the default value will never be applied.
	 *
	 * In order to solve these issues, we recommend that all new projects
	 * explicitly specify this option as true.
	 */
	emptyStringAsUndefined: true,
});
