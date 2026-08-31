import { createServerFn } from "@tanstack/react-start";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { createClienteSchema } from "../schemas/cliente";

export const createCliente = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("clientes:create")])
	.validator(createClienteSchema)
	.handler(async ({ data }) => {
		const [cliente] = await db
			.insert(schema.cliente)
			.values({
				nome: data.nome,
				email: data.email || null,
				telefone: data.telefone || null,
				documento: data.documento || null,
				dataNascimento: data.dataNascimento
					? new Date(data.dataNascimento)
					: null,
				street: data.street || null,
				number: data.number || null,
				complement: data.complement || null,
				neighborhood: data.neighborhood || null,
				city: data.city || null,
				uf: data.uf || null,
				cep: data.cep || null,
			})
			.returning();

		return cliente;
	});
