import { eq } from "drizzle-orm";
import { logAudit } from "#/core/auth/audit";
import { db, schema } from "#/core/db";

/**
 * Cron diário: reconcilia `license_cycle.creationBlockedAt` contra
 * `cycleEndsAt` (editada só via acesso direto ao banco — sem UI/rota no
 * app). `>=` em vez de `===`, mesmo motivo do cron de assinatura: se o cron
 * ficar um dia sem rodar, ainda alcança a transição no dia seguinte. Sem
 * linha na tabela = nunca bloqueado (instalações sem ciclo configurado).
 */
export async function checkLicenseCycle(): Promise<{
	blocked: boolean;
	changed: boolean;
}> {
	const [row] = await db.select().from(schema.licenseCycle).limit(1);

	if (!row) return { blocked: false, changed: false };

	const cycleEnded = row.cycleEndsAt !== null && new Date() >= row.cycleEndsAt;

	if (cycleEnded && !row.creationBlockedAt) {
		await db
			.update(schema.licenseCycle)
			.set({ creationBlockedAt: new Date() })
			.where(eq(schema.licenseCycle.id, row.id));

		await logAudit({
			userId: null,
			action: "crons:license_cycle_blocked",
			resource: "license_cycle",
			resourceId: row.id,
		});

		return { blocked: true, changed: true };
	}

	if (!cycleEnded && row.creationBlockedAt) {
		await db
			.update(schema.licenseCycle)
			.set({ creationBlockedAt: null })
			.where(eq(schema.licenseCycle.id, row.id));

		await logAudit({
			userId: null,
			action: "crons:license_cycle_unblocked",
			resource: "license_cycle",
			resourceId: row.id,
		});

		return { blocked: false, changed: true };
	}

	return { blocked: Boolean(row.creationBlockedAt), changed: false };
}
