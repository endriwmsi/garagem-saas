CREATE TABLE "service_plan" (
	"id" text PRIMARY KEY NOT NULL,
	"service_id" text NOT NULL,
	"plan_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "services" ADD COLUMN "available_to_all_plans" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "plan" ADD COLUMN "allows_referral_pricing" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "service_plan" ADD CONSTRAINT "service_plan_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_plan" ADD CONSTRAINT "service_plan_plan_id_plan_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."plan"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "service_plan_service_id_plan_id_idx" ON "service_plan" USING btree ("service_id","plan_id");--> statement-breakpoint
-- Backfill: preserva o comportamento atual (todo member já podia configurar
-- preço de custo dos indicados) — planos criados depois disso nascem com o
-- default `false` da coluna, e o admin decide caso a caso via /gerenciar-planos.
UPDATE "plan" SET "allows_referral_pricing" = true;