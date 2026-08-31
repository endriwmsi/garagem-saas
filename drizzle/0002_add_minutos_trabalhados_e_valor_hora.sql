ALTER TABLE "ordem_servico_item_servico" ADD COLUMN "minutos_trabalhados" integer;--> statement-breakpoint
ALTER TABLE "instance_settings" ADD COLUMN "valor_hora_centavos" integer DEFAULT 0 NOT NULL;