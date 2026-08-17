import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { updateAdBannerSchema } from "../schemas/ad-banner";

export const updateAdBanner = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("conteudo:manage")])
	.validator(updateAdBannerSchema)
	.handler(async ({ data, context }) => {
		const [existing] = await db
			.select({ isRequired: schema.adBanner.isRequired })
			.from(schema.adBanner)
			.where(eq(schema.adBanner.id, data.id))
			.limit(1);

		// Defesa em profundidade: banners obrigatórios nem aparecem em
		// `listAdBanners`, então a UI nunca chega a chamar isto pra eles — mas
		// um id obrigatório chamado direto (API) também é recusado aqui.
		if (!existing || existing.isRequired) {
			throw new Error("Este banner não pode ser editado.");
		}

		const [banner] = await db
			.update(schema.adBanner)
			.set({
				desktopImageUrl: data.desktopImageUrl,
				mobileImageUrl: data.mobileImageUrl,
				alt: data.alt,
				href: data.href || null,
				active: data.active,
				order: data.order,
			})
			.where(eq(schema.adBanner.id, data.id))
			.returning();

		await logAudit({
			userId: context.user.id,
			action: "conteudo:update_ad_banner",
			resource: "ad_banner",
			resourceId: banner.id,
		});

		return banner;
	});
