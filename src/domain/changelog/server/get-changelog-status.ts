import { createServerFn } from "@tanstack/react-start";
import { desc, eq } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import {
	getCachedChangelogLatest,
	setCachedChangelogLatest,
} from "#/core/cache";
import { db, schema } from "#/core/db";

/**
 * "Tem changelog novo?" (seção 9.3): compara o `publishedAt` mais recente
 * (do KV, com fallback pro banco em cache miss) contra
 * `user.lastSeenChangelogAt` — zero query extra no caminho quente, já que o
 * usuário já vem no contexto da sessão.
 */
export const getChangelogStatus = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.handler(async ({ context }) => {
		let latestPublishedAt = await getCachedChangelogLatest();

		if (!latestPublishedAt) {
			const [latest] = await db
				.select({ publishedAt: schema.changelog.publishedAt })
				.from(schema.changelog)
				.where(eq(schema.changelog.published, true))
				.orderBy(desc(schema.changelog.publishedAt))
				.limit(1);

			latestPublishedAt = latest?.publishedAt ?? null;
			if (latestPublishedAt) {
				await setCachedChangelogLatest(latestPublishedAt);
			}
		}

		if (!latestPublishedAt) {
			return { hasNew: false };
		}

		const lastSeen = context.user.lastSeenChangelogAt;
		return { hasNew: !lastSeen || latestPublishedAt > lastSeen };
	});
