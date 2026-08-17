import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createAcao } from "../server/create-acao";
import { deleteAcao } from "../server/delete-acao";
import { listAcoes } from "../server/list-acoes";
import { listAcoesForEnvio } from "../server/list-acoes-for-envio";
import { updateAcao } from "../server/update-acao";

export function useAcoes() {
	return useQuery({
		queryKey: ["acoes"],
		queryFn: () => listAcoes(),
	});
}

export function useAcoesForEnvio() {
	return useQuery({
		queryKey: ["acoes", "for-envio"],
		queryFn: () => listAcoesForEnvio(),
	});
}

export function useCreateAcao() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof createAcao>[0]["data"]) =>
			createAcao({ data }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["acoes"] }),
	});
}

export function useUpdateAcao() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof updateAcao>[0]["data"]) =>
			updateAcao({ data }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["acoes"] }),
	});
}

export function useDeleteAcao() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => deleteAcao({ data: { id } }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["acoes"] }),
	});
}
