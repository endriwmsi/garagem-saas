ALTER TABLE "estagio_funil" ADD COLUMN "libera_mecanico" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "funcionario" ADD COLUMN "pin_hash" text;--> statement-breakpoint
ALTER TABLE "ordem_servico" ADD COLUMN "estagio_alterado_em" timestamp with time zone DEFAULT now() NOT NULL;