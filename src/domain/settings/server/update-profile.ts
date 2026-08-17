import { createServerFn } from "@tanstack/react-start";
import { and, eq, ne, or } from "drizzle-orm";
import { authMiddleware } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { updateProfileSchema } from "../schemas/settings";

/**
 * Atualiza o próprio perfil (nome/e-mail/telefone/CPF/CNPJ/endereço) —
 * qualquer usuário autenticado, member ou seat, sem permissão especial (é a
 * própria conta). Trocar o e-mail derruba `emailVerified` — o endereço novo
 * ainda não foi confirmado, mesmo que o antigo tivesse sido.
 */
export const updateProfile = createServerFn({ method: "POST" })
	.middleware([authMiddleware])
	.validator(updateProfileSchema)
	.handler(async ({ data, context }) => {
		if (data.email && data.email !== context.user.email) {
			const [existing] = await db
				.select({ id: schema.user.id })
				.from(schema.user)
				.where(eq(schema.user.email, data.email))
				.limit(1);

			if (existing) {
				throw new Error("Este e-mail já está em uso.");
			}
		}

		// cpf/cnpj são unique no schema (seção 5.1) — checa antes pra devolver
		// um erro claro em vez do erro cru de constraint do Postgres.
		if (data.cpf || data.cnpj) {
			const conditions = [];
			if (data.cpf) conditions.push(eq(schema.user.cpf, data.cpf));
			if (data.cnpj) conditions.push(eq(schema.user.cnpj, data.cnpj));

			const [existing] = await db
				.select({ id: schema.user.id })
				.from(schema.user)
				.where(and(ne(schema.user.id, context.user.id), or(...conditions)))
				.limit(1);

			if (existing) {
				throw new Error("Este CPF/CNPJ já está em uso.");
			}
		}

		const [updated] = await db
			.update(schema.user)
			.set({
				...(data.name ? { name: data.name } : {}),
				...(data.email && data.email !== context.user.email
					? { email: data.email, emailVerified: false }
					: {}),
				...(data.phone !== undefined ? { phone: data.phone } : {}),
				...(data.cpf !== undefined ? { cpf: data.cpf || null } : {}),
				...(data.cnpj !== undefined ? { cnpj: data.cnpj || null } : {}),
				...(data.street !== undefined ? { street: data.street } : {}),
				...(data.number !== undefined ? { number: data.number } : {}),
				...(data.complement !== undefined
					? { complement: data.complement }
					: {}),
				...(data.neighborhood !== undefined
					? { neighborhood: data.neighborhood }
					: {}),
				...(data.city !== undefined ? { city: data.city } : {}),
				...(data.uf !== undefined ? { uf: data.uf } : {}),
				...(data.cep !== undefined ? { cep: data.cep } : {}),
			})
			.where(eq(schema.user.id, context.user.id))
			.returning();

		return updated;
	});
