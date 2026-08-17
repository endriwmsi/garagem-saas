CREATE TYPE "public"."pix_charge_status" AS ENUM('pending', 'confirmed', 'expired');--> statement-breakpoint
CREATE TABLE "pix_charge" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"total_amount_in_cents" integer NOT NULL,
	"br_code" text,
	"status" "pix_charge_status" DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"confirmed_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "service_request" ADD COLUMN "pix_charge_id" text;--> statement-breakpoint
ALTER TABLE "pix_charge" ADD CONSTRAINT "pix_charge_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_request" ADD CONSTRAINT "service_request_pix_charge_id_pix_charge_id_fk" FOREIGN KEY ("pix_charge_id") REFERENCES "public"."pix_charge"("id") ON DELETE no action ON UPDATE no action;