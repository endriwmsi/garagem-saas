import { z } from "zod";

const veiculoBaseSchema = z.object({
	clienteId: z.string().min(1, "Selecione um cliente."),
	placa: z.string().min(1, "Informe a placa."),
	modelo: z.string().min(1, "Informe o modelo."),
	marca: z.string().optional(),
	ano: z.number().int().min(1900).max(2100).optional(),
	km: z.number().int().min(0).optional(),
});

export const createVeiculoSchema = veiculoBaseSchema;
export type CreateVeiculoInput = z.infer<typeof createVeiculoSchema>;

export const updateVeiculoSchema = veiculoBaseSchema.extend({
	id: z.string().min(1),
});
export type UpdateVeiculoInput = z.infer<typeof updateVeiculoSchema>;

export const deleteVeiculoSchema = z.object({ id: z.string().min(1) });

export const listVeiculosSearchSchema = z.object({
	search: z.string().catch(""),
});
export type ListVeiculosSearch = z.infer<typeof listVeiculosSearchSchema>;
