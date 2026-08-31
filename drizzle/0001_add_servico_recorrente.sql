ALTER TYPE "public"."notification_type" ADD VALUE 'manutencao_recorrente';--> statement-breakpoint
ALTER TABLE "services" ADD COLUMN "is_recorrente" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "services" ADD COLUMN "intervalo_dias_recomendado" integer;