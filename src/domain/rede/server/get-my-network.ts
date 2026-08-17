import { createServerFn } from "@tanstack/react-start";
import { inArray } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { getSubscriptionAccess } from "#/domain/assinaturas/server/subscription-access";
import { buildForest } from "../lib/build-tree";
import type { NetworkReferral } from "../types/rede";

const MAX_LEVELS = 10;

// Rede de um member (seção 5.7, mesmo limite de 10 níveis do cálculo de
// comissão em `process-commission.ts`) — nunca expõe indicados de outro
// member. Exige assinatura em dia: o layout do dashboard já borra a tela pra
// quem está vencido, isto aqui é a segunda barreira (dados não devem sair
// nem por chamada direta à server function).
export const getMyNetwork = createServerFn({ method: "GET" })
	.middleware([authMiddleware])
	.handler(async ({ context }) => {
		const { user } = context;

		if (user.accountType !== "member") {
			throw new Error("MEMBERS_ONLY");
		}

		const access = await getSubscriptionAccess(user.id);
		if (!access.allowed) {
			throw new Error("SUBSCRIPTION_REQUIRED");
		}

		const referrals: NetworkReferral[] = [];
		let codesAtLevel = [user.referralCode];

		for (
			let level = 1;
			level <= MAX_LEVELS && codesAtLevel.length > 0;
			level++
		) {
			const found = await db
				.select({
					id: schema.user.id,
					name: schema.user.name,
					email: schema.user.email,
					referralCode: schema.user.referralCode,
					referredBy: schema.user.referredBy,
					accountType: schema.user.accountType,
					approved: schema.user.approved,
					banned: schema.user.banned,
					createdAt: schema.user.createdAt,
				})
				.from(schema.user)
				.where(inArray(schema.user.referredBy, codesAtLevel));

			if (found.length === 0) break;

			for (const row of found) {
				referrals.push({ ...row, level });
			}
			codesAtLevel = found.map((row) => row.referralCode);
		}

		const selfNode = {
			id: user.id,
			name: user.name,
			email: user.email,
			referralCode: user.referralCode,
			referredBy: null,
			accountType: "member" as const,
			approved: true,
			banned: false,
			createdAt: user.createdAt,
		};

		const tree = buildForest([selfNode, ...referrals]);

		return { tree, referrals, total: referrals.length };
	});
