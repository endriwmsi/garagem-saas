import { z } from "zod";

const clienteBaseSchema = z.object({
	nome: z.string().min(2, "Informe o nome do cliente."),
	email: z.email("E-mail inválido.").optional().or(z.literal("")),
	telefone: z.string().optional(),
	documento: z.string().optional(),
	// Vem do <input type="date"> como "YYYY-MM-DD" — convertido pro Date no
	// server function, não aqui (mantém o schema client-safe).
	dataNascimento: z.string().optional(),
	street: z.string().optional(),
	number: z.string().optional(),
	complement: z.string().optional(),
	neighborhood: z.string().optional(),
	city: z.string().optional(),
	uf: z.string().optional(),
	cep: z.string().optional(),
});

export const createClienteSchema = clienteBaseSchema;
export type CreateClienteInput = z.infer<typeof createClienteSchema>;

export const updateClienteSchema = clienteBaseSchema.extend({
	id: z.string().min(1),
});
export type UpdateClienteInput = z.infer<typeof updateClienteSchema>;

export const deleteClienteSchema = z.object({ id: z.string().min(1) });

export const listClientesSearchSchema = z.object({
	search: z.string().catch(""),
});
export type ListClientesSearch = z.infer<typeof listClientesSearchSchema>;
