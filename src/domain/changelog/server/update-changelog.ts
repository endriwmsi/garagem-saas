import { createServerFn } from "@tanstack/react-start";
import { and, eq, ne } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { setCachedChangelogLatest } from "#/core/cache";
import { db, schema } from "#/core/db";
import { slugify } from "#/shared/lib/slug";
import { updateChangelogSchema } from "../schemas/changelog";

async function ensureUniqueSlug(baseSlug: string, excludeId: string) {
	let candidate = baseSlug;
	let suffix = 2;

	for (;;) {
		const [existing] = await db
			.select({ id: schema.changelog.id })
			.from(schema.changelog)
			.where(
				and(
					eq(schema.changelog.slug, candidate),
					ne(schema.changelog.id, excludeId),
				),
			)
			.limit(1);

		if (!existing) return candidate;
		candidate = `${baseSlug}-${suffix}`;
		suffix += 1;
	}
}

export const updateChangelog = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("conteudo:manage")])
	.validator(updateChangelogSchema)
	.handler(async ({ data }) => {
		const [existing] = await db
			.select({ published: schema.changelog.published })
			.from(schema.changelog)
			.where(eq(schema.changelog.id, data.id))
			.limit(1);

		if (!existing) {
			throw new Error("Changelog não encontrado.");
		}

		const slug = await ensureUniqueSlug(
			slugify(data.slug || data.title),
			data.id,
		);

		// publishedAt só é setada na primeira vez que vira published=true —
		// não é sobrescrita a cada edição de um changelog já publicado.
		const publishedAt =
			data.published && !existing.published ? new Date() : undefined;

		const [entry] = await db
			.update(schema.changelog)
			.set({
				title: data.title,
				slug,
				summary: data.summary,
				content: data.content,
				published: data.published,
				...(publishedAt ? { publishedAt } : {}),
			})
			.where(eq(schema.changelog.id, data.id))
			.returning();

		if (entry.published && entry.publishedAt) {
			await setCachedChangelogLatest(entry.publishedAt);
		}

		return entry;
	});
