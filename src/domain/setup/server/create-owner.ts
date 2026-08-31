import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { auth } from "#/core/auth/config";
import { db, schema } from "#/core/db";
import { seedDefaultEstagios, seedDefaultRoles } from "#/core/db/seed";
import { createOwnerSchema } from "../schemas/create-owner";

/**
 * Wizard de primeira execução (`/setup`) — só funciona com banco vazio (seção
 * 8). Cria o Owner (imutável: não pode ser desativado, excluído ou ter a role
 * alterada), semeia as roles padrão e configura `instance_settings`.
 */
export const createOwner = createServerFn({ method: "POST" })
	.validator(createOwnerSchema)
	.handler(async ({ data }) => {
		const [existingOwner] = await db
			.select({ id: schema.user.id })
			.from(schema.user)
			.where(eq(schema.user.isOwner, true))
			.limit(1);

		if (existingOwner) {
			throw new Error("SETUP_ALREADY_DONE");
		}

		const roles = await seedDefaultRoles();
		const ownerRole = roles.find((role) => role.name === "Owner");

		if (!ownerRole) {
			throw new Error("Falha ao semear as roles padrão da instalação.");
		}

		await seedDefaultEstagios();

		const signUpResult = await auth.api.signUpEmail({
			body: {
				email: data.email,
				password: data.password,
				name: data.name,
				username: data.username,
			},
		});

		if (!signUpResult?.user) {
			throw new Error("Falha ao criar o usuário Owner.");
		}

		await db
			.update(schema.user)
			.set({
				isOwner: true,
				accountType: "seat",
				approved: true,
				roleId: ownerRole.id,
			})
			.where(eq(schema.user.id, signUpResult.user.id));

		await db.insert(schema.funcionario).values({
			userId: signUpResult.user.id,
		});

		await db.insert(schema.instanceSettings).values({
			companyName: data.companyName,
		});

		return { success: true as const };
	});

/**
 * Usada pela rota `/setup` no `beforeLoad`: o wizard só pode rodar enquanto
 * não existir nenhum Owner na instalação.
 */
export const checkSetupStatus = createServerFn({ method: "GET" }).handler(
	async () => {
		const [existingOwner] = await db
			.select({ id: schema.user.id })
			.from(schema.user)
			.where(eq(schema.user.isOwner, true))
			.limit(1);

		return { alreadySetUp: Boolean(existingOwner) };
	},
);
