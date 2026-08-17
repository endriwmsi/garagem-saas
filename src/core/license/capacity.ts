import { and, count, eq, gt, isNull } from "drizzle-orm";
import { db, schema } from "#/core/db";
import { getLicense } from "./index";

/**
 * `seats ativos + convites pendentes não expirados >= license.maxSeats`
 * bloqueia novo convite (seção 4). "Ativo" aqui é `banned = false` — não há
 * um flag de desativação separado no modelo de dados; desativar um seat é
 * baní-lo (libera a vaga imediatamente).
 */
export async function requireSeatCapacity(): Promise<void> {
	const license = await getLicense();

	const [{ value: activeSeats }] = await db
		.select({ value: count() })
		.from(schema.user)
		.where(
			and(eq(schema.user.accountType, "seat"), eq(schema.user.banned, false)),
		);

	const [{ value: pendingInvites }] = await db
		.select({ value: count() })
		.from(schema.seatInvitation)
		.where(
			and(
				isNull(schema.seatInvitation.acceptedAt),
				gt(schema.seatInvitation.expiresAt, new Date()),
			),
		);

	if (activeSeats + pendingInvites >= license.maxSeats) {
		throw new Error("SEAT_LIMIT_REACHED");
	}
}

/**
 * Contagem oficial para `maxUsers` = members aprovados + pendentes de
 * aprovação (seção 4) — nunca aprovar acima do limite. Enforcement nos dois
 * pontos: sign-up e aprovação (implementados na Fase 6).
 */
export async function requireUserCapacity(): Promise<void> {
	const license = await getLicense();

	const [{ value: members }] = await db
		.select({ value: count() })
		.from(schema.user)
		.where(
			and(eq(schema.user.accountType, "member"), eq(schema.user.banned, false)),
		);

	if (members >= license.maxUsers) {
		throw new Error("USER_LIMIT_REACHED");
	}
}
