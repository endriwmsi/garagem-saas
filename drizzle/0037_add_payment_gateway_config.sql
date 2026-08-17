CREATE TYPE "public"."payment_gateway_provider" AS ENUM('woovi', 'asaas');--> statement-breakpoint
CREATE TABLE "payment_gateway_config" (
	"id" text PRIMARY KEY NOT NULL,
	"provider" "payment_gateway_provider" NOT NULL,
	"active" boolean DEFAULT false NOT NULL,
	"credentials_ciphertext" text NOT NULL,
	"webhook_secret" text NOT NULL,
	"last_tested_at" timestamp with time zone,
	"last_test_ok" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payment_gateway_config_provider_unique" UNIQUE("provider")
);
--> statement-breakpoint
ALTER TABLE "pix_charge" ADD COLUMN "provider" text;--> statement-breakpoint
CREATE UNIQUE INDEX "payment_gateway_config_active_idx" ON "payment_gateway_config" USING btree ("active") WHERE "payment_gateway_config"."active" = true;