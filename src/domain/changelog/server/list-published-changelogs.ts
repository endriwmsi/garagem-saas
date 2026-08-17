import { createServerFn } from "@tanstack/react-start";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "#/core/db";

// Página pública (seção 5.11) — sem `authMiddleware`, qualquer visitante lê.
export const listPublishedChangelogs = createServerFn({
	method: "GET",
}).handler(async () => {
	return db
		.select({
			id: schema.changelog.id,
			title: schema.changelog.title,
			slug: schema.changelog.slug,
			summary: schema.changelog.summary,
			content: schema.changelog.content,
			publishedAt: schema.changelog.publishedAt,
		})
		.from(schema.changelog)
		.where(eq(schema.changelog.published, true))
		.orderBy(desc(schema.changelog.publishedAt));
});
