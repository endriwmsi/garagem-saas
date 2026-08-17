import { and, eq, ne } from "drizzle-orm";
import { db, schema } from "#/core/db";

/**
 * O slug é gerado automaticamente a partir do título (client-side) — títulos
 * parecidos ("Limpa Nome" / "Limpa Nome ") produzem o mesmo slug. Aqui é
 * onde a unicidade de verdade é garantida: acrescenta `-2`, `-3`... até achar
 * um slug livre.
 */
export async function ensureUniqueSlug(
	baseSlug: string,
	excludeId?: string,
): Promise<string> {
	let candidate = baseSlug;
	let suffix = 2;

	for (;;) {
		const condition = excludeId
			? and(
					eq(schema.services.slug, candidate),
					ne(schema.services.id, excludeId),
				)
			: eq(schema.services.slug, candidate);

		const [existing] = await db
			.select({ id: schema.services.id })
			.from(schema.services)
			.where(condition)
			.limit(1);

		if (!existing) {
			return candidate;
		}

		candidate = `${baseSlug}-${suffix}`;
		suffix += 1;
	}
}
