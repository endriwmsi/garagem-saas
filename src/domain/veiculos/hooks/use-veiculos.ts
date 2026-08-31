import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ListVeiculosSearch } from "../schemas/veiculo";
import { createVeiculo } from "../server/create-veiculo";
import { deleteVeiculo } from "../server/delete-veiculo";
import { getVeiculo } from "../server/get-veiculo";
import { getVeiculoRecurringStatus } from "../server/get-veiculo-recurring-status";
import { listVeiculos, listVeiculosByCliente } from "../server/list-veiculos";
import { updateVeiculo } from "../server/update-veiculo";

export function useVeiculos(search: ListVeiculosSearch) {
	return useQuery({
		queryKey: ["veiculos", search],
		queryFn: () => listVeiculos({ data: search }),
	});
}

export function useVeiculosByCliente(clienteId: string | undefined) {
	return useQuery({
		queryKey: ["veiculos", "by-cliente", clienteId],
		queryFn: () => listVeiculosByCliente({ data: clienteId as string }),
		enabled: Boolean(clienteId),
	});
}

export function useVeiculo(id: string | undefined) {
	return useQuery({
		queryKey: ["veiculos", id],
		queryFn: () => getVeiculo({ data: id as string }),
		enabled: Boolean(id),
	});
}

export function useVeiculoRecurringStatus(id: string | undefined) {
	return useQuery({
		queryKey: ["veiculos", id, "recurring-status"],
		queryFn: () => getVeiculoRecurringStatus({ data: id as string }),
		enabled: Boolean(id),
	});
}

function invalidateVeiculos(queryClient: ReturnType<typeof useQueryClient>) {
	queryClient.invalidateQueries({ queryKey: ["veiculos"] });
}

export function useCreateVeiculo() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof createVeiculo>[0]["data"]) =>
			createVeiculo({ data }),
		onSuccess: () => invalidateVeiculos(queryClient),
	});
}

export function useUpdateVeiculo() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof updateVeiculo>[0]["data"]) =>
			updateVeiculo({ data }),
		onSuccess: () => invalidateVeiculos(queryClient),
	});
}

export function useDeleteVeiculo() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => deleteVeiculo({ data: { id } }),
		onSuccess: () => invalidateVeiculos(queryClient),
	});
}
