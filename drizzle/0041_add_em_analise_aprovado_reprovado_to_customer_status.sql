ALTER TYPE "public"."service_request_customer_status" ADD VALUE 'em_analise' BEFORE 'baixas_iniciadas';--> statement-breakpoint
ALTER TYPE "public"."service_request_customer_status" ADD VALUE 'aprovado' BEFORE 'baixas_iniciadas';--> statement-breakpoint
ALTER TYPE "public"."service_request_customer_status" ADD VALUE 'reprovado' BEFORE 'baixas_iniciadas';