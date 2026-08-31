import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ListClientesSearch } from "../schemas/cliente";
import { createCliente } from "../server/create-cliente";
import { deleteCliente } from "../server/delete-cliente";
import { getCliente } from "../server/get-cliente";
import { listClientes } from "../server/list-clientes";
import { updateCliente } from "../server/update-cliente";

export function useClientes(search: ListClientesSearch) {
	return useQuery({
		queryKey: ["clientes", search],
		queryFn: () => listClientes({ data: search }),
	});
}

export function useCliente(id: string | undefined) {
	return useQuery({
		queryKey: ["clientes", id],
		queryFn: () => getCliente({ data: id as string }),
		enabled: Boolean(id),
	});
}

export function useCreateCliente() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof createCliente>[0]["data"]) =>
			createCliente({ data }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["clientes"] }),
	});
}

export function useUpdateCliente() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof updateCliente>[0]["data"]) =>
			updateCliente({ data }),
		onSuccess: (_result, variables) => {
			queryClient.invalidateQueries({ queryKey: ["clientes"] });
			queryClient.invalidateQueries({ queryKey: ["clientes", variables.id] });
		},
	});
}

export function useDeleteCliente() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => deleteCliente({ data: { id } }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["clientes"] }),
	});
}
