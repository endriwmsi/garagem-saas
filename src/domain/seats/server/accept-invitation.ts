import { createServerFn } from "@tanstack/react-start";
import { and, eq, gt, isNull } from "drizzle-orm";
import { auth } from "#/core/auth/config";
import { db, schema } from "#/core/db";
import { acceptInvitationSchema } from "../schemas/seat";

async function findValidInvitation(token: string) {
	const [invitation] = await db
		.select()
		.from(schema.seatInvitation)
		.where(
			and(
				eq(schema.seatInvitation.token, token),
				isNull(schema.seatInvitation.acceptedAt),
				gt(schema.seatInvitation.expiresAt, new Date()),
			),
		)
		.limit(1);

	return invitation;
}

export const getInvitationByToken = createServerFn({ method: "GET" })
	.validator((token: unknown) => (typeof token === "string" ? token : ""))
	.handler(async ({ data: token }) => {
		const invitation = await findValidInvitation(token);
		if (!invitation) {
			return null;
		}
		return { email: invitation.email };
	});

export const acceptInvitation = createServerFn({ method: "POST" })
	.validator(acceptInvitationSchema)
	.handler(async ({ data }) => {
		const invitation = await findValidInvitation(data.token);

		if (!invitation) {
			throw new Error("Convite inválido ou expirado.");
		}

		const signUpResult = await auth.api.signUpEmail({
			body: {
				email: invitation.email,
				password: data.password,
				name: data.name,
				// Campo do plugin `username` — Better Auth valida unicidade e
				// normaliza (lowercase) antes de gravar.
				username: data.username,
			},
		});

		if (!signUpResult?.user) {
			throw new Error("Falha ao criar a conta.");
		}

		await db
			.update(schema.user)
			.set({
				accountType: "seat",
				approved: true,
				roleId: invitation.roleId,
			})
			.where(eq(schema.user.id, signUpResult.user.id));

		// Extensão 1:1 de dados de emprego — nasce vazia, RH preenche
		// salário/valor-hora depois em `/gerenciar-equipe`.
		await db.insert(schema.funcionario).values({
			userId: signUpResult.user.id,
		});

		await db
			.update(schema.seatInvitation)
			.set({ acceptedAt: new Date() })
			.where(eq(schema.seatInvitation.id, invitation.id));

		return { success: true as const };
	});
