import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	createAssociacao,
	deleteAssociacao,
	listAssociacoes,
	updateAssociacao,
} from "../server/associacao-crud";

export function useAssociacoes() {
	return useQuery({
		queryKey: ["associacoes"],
		queryFn: () => listAssociacoes(),
	});
}

export function useCreateAssociacao() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof createAssociacao>[0]["data"]) =>
			createAssociacao({ data }),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: ["associacoes"] }),
	});
}

export function useUpdateAssociacao() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof updateAssociacao>[0]["data"]) =>
			updateAssociacao({ data }),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: ["associacoes"] }),
	});
}

export function useDeleteAssociacao() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => deleteAssociacao({ data: { id } }),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: ["associacoes"] }),
	});
}
