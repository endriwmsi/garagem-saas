import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

export const getMyBalance = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.handler(async ({ context }) => {
		const [balance] = await db
			.select()
			.from(schema.userBalance)
			.where(eq(schema.userBalance.userId, context.user.id))
			.limit(1);

		return (
			balance ?? {
				availableBalanceInCents: 0,
				pendingBalanceInCents: 0,
				totalWithdrawnInCents: 0,
			}
		);
	});
