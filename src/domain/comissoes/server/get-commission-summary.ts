import { createServerFn } from "@tanstack/react-start";
import { sum } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

// Soma o ledger `userBalance` (mesma tabela da página /saldo do member), não
// agrupa por `commission.status`: saque (request/approve/reject/markPaid)
// só mexe em `userBalance`, nunca na linha de `commission` de origem — somar
// por status de comissão sub-contaria "já sacado" (fica em `available` pra
// sempre a menos que alguém use o toggle manual de set-commission-paid).
export const getCommissionSummary = createServerFn({ method: "GET" })
	.middleware([authMiddleware, requirePermission("financeiro:read")])
	.handler(async () => {
		const [row] = await db
			.select({
				availableInCents: sum(schema.userBalance.availableBalanceInCents),
				pendingInCents: sum(schema.userBalance.pendingBalanceInCents),
				paidInCents: sum(schema.userBalance.totalWithdrawnInCents),
			})
			.from(schema.userBalance);

		return {
			paidInCents: Number(row?.paidInCents ?? 0),
			pendingInCents: Number(row?.pendingInCents ?? 0),
			availableInCents: Number(row?.availableInCents ?? 0),
		};
	});
