import { createServerFn } from "@tanstack/react-start";
import { and, eq, ne } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { setCachedChangelogLatest } from "#/core/cache";
import { db, schema } from "#/core/db";
import { slugify } from "#/shared/lib/slug";
import { changelogSchema } from "../schemas/changelog";

async function ensureUniqueSlug(baseSlug: string, excludeId?: string) {
	let candidate = baseSlug;
	let suffix = 2;

	for (;;) {
		const condition = excludeId
			? and(
					eq(schema.changelog.slug, candidate),
					ne(schema.changelog.id, excludeId),
				)
			: eq(schema.changelog.slug, candidate);

		const [existing] = await db
			.select({ id: schema.changelog.id })
			.from(schema.changelog)
			.where(condition)
			.limit(1);

		if (!existing) return candidate;
		candidate = `${baseSlug}-${suffix}`;
		suffix += 1;
	}
}

export const createChangelog = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("conteudo:manage")])
	.validator(changelogSchema)
	.handler(async ({ data, context }) => {
		const slug = await ensureUniqueSlug(slugify(data.slug || data.title));

		const [entry] = await db
			.insert(schema.changelog)
			.values({
				title: data.title,
				slug,
				summary: data.summary,
				content: data.content,
				published: data.published,
				publishedAt: data.published ? new Date() : null,
				createdById: context.user.id,
			})
			.returning();

		// Write-through (seção 9.3) — publicar já atualiza o KV na mesma
		// operação, sem esperar o próximo cache miss.
		if (entry.published && entry.publishedAt) {
			await setCachedChangelogLatest(entry.publishedAt);
		}

		return entry;
	});
