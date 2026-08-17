import { sql } from "drizzle-orm";
import {
	boolean,
	pgEnum,
	pgTable,
	text,
	timestamp,
	uniqueIndex,
} from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";

// Providers de gateway de pagamento suportados — cada um implementa
// `PaymentGatewayClient` (ver `src/domain/gateways/lib/types.ts`). Novo
// provider = novo valor aqui + novo client, sem mexer no resto do fluxo de
// pagamento (envios/assinatura/webhook já são agnósticos de provider).
export const paymentGatewayProviderEnum = pgEnum("payment_gateway_provider", [
	"woovi",
	"asaas",
]);

// Config de gateway por instalação (plataforma é single-tenant — uma
// instalação por contratante) — o contratante cola as próprias chaves e
// escolhe qual provider fica ativo. Exatamente um `active = true` por vez,
// garantido pelo índice único parcial abaixo (não só por convenção de
// código), porque o contratante nunca pode acabar recebendo por dois
// gateways ao mesmo tempo.
export const paymentGatewayConfig = pgTable(
	"payment_gateway_config",
	{
		id: text()
			.primaryKey()
			.$defaultFn(() => uuidv7()),
		provider: paymentGatewayProviderEnum().notNull().unique(),
		active: boolean().notNull().default(false),
		// JSON específico do provider (ex.: Woovi: { appId, env }; Asaas: {
		// apiKey, env }), cifrado com AES-256-GCM
		// (`shared/lib/gateway-credentials.ts`) antes de gravar — nunca grava
		// chave em claro.
		credentialsCiphertext: text().notNull(),
		// Gerado por nós (`generateToken`), o contratante cola no painel do
		// gateway pra autenticar o webhook de volta — não é segredo do
		// provider, é nosso.
		webhookSecret: text().notNull(),
		lastTestedAt: timestamp({ withTimezone: true }),
		lastTestOk: boolean().notNull().default(false),
		createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp({ withTimezone: true })
			.notNull()
			.defaultNow()
			.$onUpdate(() => new Date()),
	},
	(table) => [
		uniqueIndex("payment_gateway_config_active_idx")
			.on(table.active)
			.where(sql`${table.active} = true`),
	],
);
