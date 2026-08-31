import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createAutomacao } from "../server/create-automacao";
import { deleteAutomacao } from "../server/delete-automacao";
import { listAutomacoes } from "../server/list-automacoes";
import { updateAutomacao } from "../server/update-automacao";

export function useAutomacoes() {
	return useQuery({
		queryKey: ["automacoes"],
		queryFn: () => listAutomacoes(),
	});
}

function invalidateAutomacoes(queryClient: ReturnType<typeof useQueryClient>) {
	queryClient.invalidateQueries({ queryKey: ["automacoes"] });
}

export function useCreateAutomacao() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof createAutomacao>[0]["data"]) =>
			createAutomacao({ data }),
		onSuccess: () => invalidateAutomacoes(queryClient),
	});
}

export function useUpdateAutomacao() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof updateAutomacao>[0]["data"]) =>
			updateAutomacao({ data }),
		onSuccess: () => invalidateAutomacoes(queryClient),
	});
}

export function useDeleteAutomacao() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => deleteAutomacao({ data: { id } }),
		onSuccess: () => invalidateAutomacoes(queryClient),
	});
}
