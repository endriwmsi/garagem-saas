import { db, schema } from "#/core/db";

/**
 * Registra uma operação sensível em `audit_log` (seção 6): aprovar member,
 * processar envio, aprovar saque, alterar preço, convidar seat, alterar
 * role, suspender comissões/reverter rede por inatividade (ação do sistema).
 * `userId` nulo identifica uma ação disparada por um cron, não por um humano.
 */
export async function logAudit(entry: {
	userId: string | null;
	action: string;
	resource: string;
	resourceId?: string | null;
	metadata?: Record<string, unknown>;
}): Promise<void> {
	await db.insert(schema.auditLog).values({
		userId: entry.userId,
		action: entry.action,
		resource: entry.resource,
		resourceId: entry.resourceId ?? null,
		metadata: entry.metadata ?? null,
	});
}
