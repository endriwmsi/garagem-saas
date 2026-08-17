CREATE TABLE "ad_banner" (
	"id" text PRIMARY KEY NOT NULL,
	"desktop_image_url" text NOT NULL,
	"mobile_image_url" text NOT NULL,
	"alt" text NOT NULL,
	"href" text,
	"active" boolean DEFAULT true NOT NULL,
	"order" integer DEFAULT 0 NOT NULL,
	"is_required" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
-- Banner padrão que já existia hardcoded no dashboard (ad-banner.tsx) antes
-- do carrossel configurável — isRequired: true pra nunca aparecer no CRUD do
-- seat (get-ad-banners.ts) e nunca poder ser excluído por ali, só via banco.
INSERT INTO "ad_banner" ("id", "desktop_image_url", "mobile_image_url", "alt", "order", "is_required")
VALUES ('01930000-0000-7000-8000-000000000001', '/assets/images/abyo-ad-banner.jpg', '/assets/images/abyo-ad-banner-mobile.jpg', 'Anúncio', 0, true);
