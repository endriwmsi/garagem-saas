import { createServerFn } from "@tanstack/react-start";
import { and, asc, eq } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";

/**
 * Área de aprendizado (member + seat) — só `authMiddleware`, sem
 * `requirePermission`, porque members nunca têm `roleId`/permissões de seat
 * (mesmo motivo de `listActiveServices`). Member nunca vê vídeo com
 * `seatOnly: true`, mesmo ativo — seat vê tudo que está ativo.
 */
export const listActiveAulas = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.handler(async ({ context }) => {
		const conditions = [eq(schema.videoAula.active, true)];
		if (context.user.accountType === "member") {
			conditions.push(eq(schema.videoAula.seatOnly, false));
		}

		return db
			.select()
			.from(schema.videoAula)
			.where(and(...conditions))
			.orderBy(asc(schema.videoAula.order));
	});
