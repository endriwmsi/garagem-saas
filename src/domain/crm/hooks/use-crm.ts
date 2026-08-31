import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createEstagio } from "../server/create-estagio";
import { deleteEstagio } from "../server/delete-estagio";
import { reorderEstagios } from "../server/reorder-estagios";
import { updateEstagioFunil } from "../server/update-estagio-funil";

function invalidateEstagios(queryClient: ReturnType<typeof useQueryClient>) {
	queryClient.invalidateQueries({ queryKey: ["estagios-funil"] });
	queryClient.invalidateQueries({ queryKey: ["ordens-servico"] });
}

export function useCreateEstagio() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof createEstagio>[0]["data"]) =>
			createEstagio({ data }),
		onSuccess: () => invalidateEstagios(queryClient),
	});
}

export function useUpdateEstagioFunil() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof updateEstagioFunil>[0]["data"]) =>
			updateEstagioFunil({ data }),
		onSuccess: () => invalidateEstagios(queryClient),
	});
}

export function useDeleteEstagio() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => deleteEstagio({ data: { id } }),
		onSuccess: () => invalidateEstagios(queryClient),
	});
}

export function useReorderEstagios() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (order: Array<{ id: string; ordem: number }>) =>
			reorderEstagios({ data: { order } }),
		onSuccess: () => invalidateEstagios(queryClient),
	});
}
