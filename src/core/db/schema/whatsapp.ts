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

// Providers de WhatsApp suportados — cada um implementa `WhatsAppClient`
// (`src/domain/whatsapp/lib/types.ts`). Novo provider = novo valor aqui +
// novo client, sem mexer no resto do fluxo de automação (Fase 10).
export const whatsappGatewayProviderEnum = pgEnum("whatsapp_gateway_provider", [
	"meta_cloud",
	"evolution",
]);

// Config de provider de WhatsApp por instalação (plataforma é single-tenant
// — uma instalação por contratante). Exatamente um `active = true` por vez,
// garantido pelo índice único parcial abaixo (não só por convenção de
// código) — mesmo desenho de `payment_gateway_config` do abyo-platform
// original (removido na Fase 0, esta tabela reaproveita o padrão pro
// domínio novo).
export const whatsappGatewayConfig = pgTable(
	"whatsapp_gateway_config",
	{
		id: text()
			.primaryKey()
			.$defaultFn(() => uuidv7()),
		provider: whatsappGatewayProviderEnum().notNull().unique(),
		active: boolean().notNull().default(false),
		// JSON específico do provider (Meta Cloud: { phoneNumberId, accessToken,
		// wabaId }; Evolution: { baseUrl, apiKey, instanceName }), cifrado com
		// AES-256-GCM (`shared/lib/gateway-credentials.ts`) antes de gravar —
		// nunca grava chave em claro.
		credentialsCiphertext: text().notNull(),
		lastTestedAt: timestamp({ withTimezone: true }),
		lastTestOk: boolean().notNull().default(false),
		createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp({ withTimezone: true })
			.notNull()
			.defaultNow()
			.$onUpdate(() => new Date()),
	},
	(table) => [
		uniqueIndex("whatsapp_gateway_config_active_idx")
			.on(table.active)
			.where(sql`${table.active} = true`),
	],
);
