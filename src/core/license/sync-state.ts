import { desc } from "drizzle-orm";
import { db, schema } from "#/core/db";
import { getLicense } from "./index";

const STALE_AFTER_MS = 60 * 60 * 1000; // 1 hora

/**
 * `license_state` registra a última validação para telemetria local (seção
 * 5.2) — grava no máximo uma vez por hora por isolate, não a cada
 * navegação da área admin.
 */
export async function syncLicenseState(): Promise<void> {
	const license = await getLicense();

	const [lastRow] = await db
		.select({ lastValidatedAt: schema.licenseState.lastValidatedAt })
		.from(schema.licenseState)
		.orderBy(desc(schema.licenseState.lastValidatedAt))
		.limit(1);

	const isStale =
		!lastRow || Date.now() - lastRow.lastValidatedAt.getTime() > STALE_AFTER_MS;

	if (!isStale) return;

	await db.insert(schema.licenseState).values({
		lastValidatedAt: new Date(),
		payload: license,
	});
}
