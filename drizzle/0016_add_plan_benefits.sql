CREATE TABLE "plan_benefit" (
	"id" text PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "plan" ADD COLUMN "benefit_ids" jsonb DEFAULT '[]'::jsonb NOT NULL;