CREATE TYPE "public"."announcement_type" AS ENUM('alert', 'success', 'class', 'info', 'new_service');--> statement-breakpoint
ALTER TABLE "services" ADD COLUMN "icon" text;--> statement-breakpoint
ALTER TABLE "announcement" ADD COLUMN "type" "announcement_type" DEFAULT 'info' NOT NULL;