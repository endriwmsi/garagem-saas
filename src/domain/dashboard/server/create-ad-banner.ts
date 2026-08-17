import { createServerFn } from "@tanstack/react-start";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { createAdBannerSchema } from "../schemas/ad-banner";

// `isRequired` nunca vem do client — a coluna fica no default (false) pra
// qualquer banner criado por aqui, só é ligada manualmente no banco.
export const createAdBanner = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("conteudo:manage")])
	.validator(createAdBannerSchema)
	.handler(async ({ data, context }) => {
		const [banner] = await db
			.insert(schema.adBanner)
			.values({
				desktopImageUrl: data.desktopImageUrl,
				mobileImageUrl: data.mobileImageUrl,
				alt: data.alt,
				href: data.href || null,
				active: data.active,
				order: data.order,
			})
			.returning();

		await logAudit({
			userId: context.user.id,
			action: "conteudo:create_ad_banner",
			resource: "ad_banner",
			resourceId: banner.id,
		});

		return banner;
	});
