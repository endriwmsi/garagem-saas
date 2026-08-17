import { db, schema } from "#/core/db";

/**
 * Leitura direta da linha singleton de `instance_settings`, sem gate de
 * permissão — usada por código server-side que precisa da config da
 * instalação fora de um contexto autenticado (ex.: `register-member.ts`,
 * cadastro público). Para leitura autenticada/administrável, ver
 * `server/get-instance-settings.ts`.
 */
export async function getInstanceSettingsRow() {
	const [row] = await db.select().from(schema.instanceSettings).limit(1);
	return row ?? null;
}
