ALTER TABLE "form_field" ALTER COLUMN "type" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."form_field_type";--> statement-breakpoint
CREATE TYPE "public"."form_field_type" AS ENUM('text', 'currency', 'phone', 'cpf', 'cnpj');--> statement-breakpoint
ALTER TABLE "form_field" ALTER COLUMN "type" SET DATA TYPE "public"."form_field_type" USING "type"::"public"."form_field_type";