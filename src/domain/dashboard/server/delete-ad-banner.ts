import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { deleteAdBannerSchema } from "../schemas/ad-banner";

export const deleteAdBanner = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("conteudo:manage")])
	.validator(deleteAdBannerSchema)
	.handler(async ({ data, context }) => {
		const [existing] = await db
			.select({ isRequired: schema.adBanner.isRequired })
			.from(schema.adBanner)
			.where(eq(schema.adBanner.id, data.id))
			.limit(1);

		// Banner obrigatório: nem aparece em `listAdBanners`, e mesmo chamado
		// direto por id não pode ser excluído — só via banco.
		if (!existing || existing.isRequired) {
			throw new Error("Este banner não pode ser excluído.");
		}

		await db.delete(schema.adBanner).where(eq(schema.adBanner.id, data.id));

		await logAudit({
			userId: context.user.id,
			action: "conteudo:delete_ad_banner",
			resource: "ad_banner",
			resourceId: data.id,
		});

		return { success: true };
	});
