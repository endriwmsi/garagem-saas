import { createServerFn } from "@tanstack/react-start";
import { eq } from "drizzle-orm";
import { authMiddleware, requirePermission } from "#/core/auth/middleware";
import { db, schema } from "#/core/db";
import { updateClienteSchema } from "../schemas/cliente";

export const updateCliente = createServerFn({ method: "POST" })
	.middleware([authMiddleware, requirePermission("clientes:update")])
	.validator(updateClienteSchema)
	.handler(async ({ data }) => {
		const [cliente] = await db
			.update(schema.cliente)
			.set({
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
			.where(eq(schema.cliente.id, data.id))
			.returning();

		if (!cliente) {
			throw new Error("Cliente não encontrado.");
		}

		return cliente;
	});
