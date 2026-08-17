CREATE TABLE "license_cycle" (
	"id" text PRIMARY KEY NOT NULL,
	"cycle_ends_at" date,
	"creation_blocked_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
