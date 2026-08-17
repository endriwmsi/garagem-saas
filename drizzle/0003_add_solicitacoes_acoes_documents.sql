CREATE TYPE "public"."service_request_customer_status" AS ENUM('aguardando', 'baixas_completas', 'baixas_negadas', 'entrar_em_contato');--> statement-breakpoint
CREATE TYPE "public"."discount_type" AS ENUM('percentage', 'fixed');--> statement-breakpoint
CREATE TYPE "public"."document_origin" AS ENUM('partner', 'end_client', 'system');--> statement-breakpoint
CREATE TYPE "public"."orgao_status" AS ENUM('aguardando_baixas', 'baixas_iniciadas', 'baixas_completas');--> statement-breakpoint
CREATE TYPE "public"."payment_mode" AS ENUM('upfront', 'on_success');--> statement-breakpoint
CREATE TYPE "public"."payment_status" AS ENUM('pending', 'confirmed', 'overdue', 'refunded', 'failed');--> statement-breakpoint
CREATE TYPE "public"."service_request_status" AS ENUM('pending', 'processing', 'completed', 'cancelled', 'rejected');--> statement-breakpoint
CREATE TYPE "public"."submission_status" AS ENUM('aguardando_preenchimento', 'preenchido', 'documentos_enviados');--> statement-breakpoint
CREATE TABLE "acao" (
	"id" text PRIMARY KEY NOT NULL,
	"nome" text NOT NULL,
	"data_inicio" timestamp with time zone,
	"data_fim" timestamp with time zone,
	"status_spc" "orgao_status" DEFAULT 'aguardando_baixas' NOT NULL,
	"status_boa_vista" "orgao_status" DEFAULT 'aguardando_baixas' NOT NULL,
	"status_serasa" "orgao_status" DEFAULT 'aguardando_baixas' NOT NULL,
	"status_cenprot_nacional" "orgao_status" DEFAULT 'aguardando_baixas' NOT NULL,
	"status_cenprot_sp" "orgao_status" DEFAULT 'aguardando_baixas' NOT NULL,
	"visivel" boolean DEFAULT true NOT NULL,
	"permite_envios" boolean DEFAULT true NOT NULL,
	"responsavel" text,
	"custo_processo" integer,
	"created_by_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "coupon" (
	"id" text PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"discount_type" "discount_type" NOT NULL,
	"discount_value" integer NOT NULL,
	"usage_limit" integer,
	"usage_count" integer DEFAULT 0 NOT NULL,
	"max_uses_per_user" integer,
	"active" boolean DEFAULT true NOT NULL,
	"valid_from" timestamp with time zone,
	"valid_until" timestamp with time zone,
	"created_by" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "coupon_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "coupon_usage" (
	"id" text PRIMARY KEY NOT NULL,
	"coupon_id" text NOT NULL,
	"user_id" text NOT NULL,
	"service_request_id" text NOT NULL,
	"discount_amount_in_cents" integer NOT NULL,
	"used_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "public_submission" (
	"id" text PRIMARY KEY NOT NULL,
	"customer_id" text NOT NULL,
	"token" text NOT NULL,
	"status" "submission_status" DEFAULT 'aguardando_preenchimento' NOT NULL,
	"signature_url" text,
	"signed_document_url" text,
	"signed_at" timestamp with time zone,
	"retroactive_date" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "public_submission_customerId_unique" UNIQUE("customer_id"),
	CONSTRAINT "public_submission_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "service_request" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"service_id" text NOT NULL,
	"acao_id" text,
	"quantity" integer NOT NULL,
	"total_price_in_cents" integer NOT NULL,
	"status" "service_request_status" DEFAULT 'pending' NOT NULL,
	"notes" text,
	"processed_at" timestamp with time zone,
	"processed_by_id" text,
	"paid" boolean DEFAULT false NOT NULL,
	"paid_at" timestamp with time zone,
	"payment_mode" "payment_mode" DEFAULT 'upfront' NOT NULL,
	"payment_status" "payment_status" DEFAULT 'pending' NOT NULL,
	"asaas_payment_id" text,
	"asaas_customer_id" text,
	"coupon_code" text,
	"discount_amount_in_cents" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "service_request_customer" (
	"id" text PRIMARY KEY NOT NULL,
	"service_request_id" text NOT NULL,
	"nome" text NOT NULL,
	"documento" text NOT NULL,
	"status" "service_request_customer_status" DEFAULT 'aguardando' NOT NULL,
	"observacao" text,
	"processed_at" timestamp with time zone,
	"processed_by_id" text,
	"extracted" boolean DEFAULT false NOT NULL,
	"extracted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "service_request_document" (
	"id" text PRIMARY KEY NOT NULL,
	"service_request_id" text NOT NULL,
	"customer_id" text,
	"url" text NOT NULL,
	"name" text NOT NULL,
	"mime_type" text NOT NULL,
	"size" integer NOT NULL,
	"uploaded_by_id" text,
	"origin" "document_origin" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "service_request_field_value" (
	"id" text PRIMARY KEY NOT NULL,
	"customer_id" text NOT NULL,
	"form_field_id" text NOT NULL,
	"value" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "acao" ADD CONSTRAINT "acao_created_by_id_user_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coupon" ADD CONSTRAINT "coupon_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coupon_usage" ADD CONSTRAINT "coupon_usage_coupon_id_coupon_id_fk" FOREIGN KEY ("coupon_id") REFERENCES "public"."coupon"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coupon_usage" ADD CONSTRAINT "coupon_usage_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "coupon_usage" ADD CONSTRAINT "coupon_usage_service_request_id_service_request_id_fk" FOREIGN KEY ("service_request_id") REFERENCES "public"."service_request"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "public_submission" ADD CONSTRAINT "public_submission_customer_id_service_request_customer_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."service_request_customer"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_request" ADD CONSTRAINT "service_request_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_request" ADD CONSTRAINT "service_request_service_id_services_id_fk" FOREIGN KEY ("service_id") REFERENCES "public"."services"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_request" ADD CONSTRAINT "service_request_acao_id_acao_id_fk" FOREIGN KEY ("acao_id") REFERENCES "public"."acao"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_request" ADD CONSTRAINT "service_request_processed_by_id_user_id_fk" FOREIGN KEY ("processed_by_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_request_customer" ADD CONSTRAINT "service_request_customer_service_request_id_service_request_id_fk" FOREIGN KEY ("service_request_id") REFERENCES "public"."service_request"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_request_customer" ADD CONSTRAINT "service_request_customer_processed_by_id_user_id_fk" FOREIGN KEY ("processed_by_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_request_document" ADD CONSTRAINT "service_request_document_service_request_id_service_request_id_fk" FOREIGN KEY ("service_request_id") REFERENCES "public"."service_request"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_request_document" ADD CONSTRAINT "service_request_document_customer_id_service_request_customer_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."service_request_customer"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_request_document" ADD CONSTRAINT "service_request_document_uploaded_by_id_user_id_fk" FOREIGN KEY ("uploaded_by_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_request_field_value" ADD CONSTRAINT "service_request_field_value_customer_id_service_request_customer_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."service_request_customer"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_request_field_value" ADD CONSTRAINT "service_request_field_value_form_field_id_form_field_id_fk" FOREIGN KEY ("form_field_id") REFERENCES "public"."form_field"("id") ON DELETE no action ON UPDATE no action;