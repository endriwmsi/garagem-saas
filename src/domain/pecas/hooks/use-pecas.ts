import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ListPecasSearch } from "../schemas/peca";
import { createMovimentacao } from "../server/create-movimentacao";
import { createPeca } from "../server/create-peca";
import { deletePeca } from "../server/delete-peca";
import { getPeca } from "../server/get-peca";
import { listMovimentacoesByPeca } from "../server/list-movimentacoes";
import { listPecas } from "../server/list-pecas";
import { togglePecaActive } from "../server/toggle-peca-active";
import { updatePeca } from "../server/update-peca";

export function usePecas(search: ListPecasSearch) {
	return useQuery({
		queryKey: ["pecas", search],
		queryFn: () => listPecas({ data: search }),
	});
}

export function usePeca(id: string | undefined) {
	return useQuery({
		queryKey: ["pecas", id],
		queryFn: () => getPeca({ data: id as string }),
		enabled: Boolean(id),
	});
}

export function useMovimentacoesByPeca(pecaId: string | undefined) {
	return useQuery({
		queryKey: ["movimentacoes-estoque", pecaId],
		queryFn: () => listMovimentacoesByPeca({ data: pecaId as string }),
		enabled: Boolean(pecaId),
	});
}

function invalidatePecas(queryClient: ReturnType<typeof useQueryClient>) {
	queryClient.invalidateQueries({ queryKey: ["pecas"] });
}

export function useCreatePeca() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof createPeca>[0]["data"]) =>
			createPeca({ data }),
		onSuccess: () => invalidatePecas(queryClient),
	});
}

export function useUpdatePeca() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof updatePeca>[0]["data"]) =>
			updatePeca({ data }),
		onSuccess: () => invalidatePecas(queryClient),
	});
}

export function useDeletePeca() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => deletePeca({ data: { id } }),
		onSuccess: () => invalidatePecas(queryClient),
	});
}

export function useTogglePecaActive() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: { id: string; isActive: boolean }) =>
			togglePecaActive({ data }),
		onSuccess: () => invalidatePecas(queryClient),
	});
}

export function useCreateMovimentacao() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof createMovimentacao>[0]["data"]) =>
			createMovimentacao({ data }),
		onSuccess: (_result, variables) => {
			invalidatePecas(queryClient);
			queryClient.invalidateQueries({
				queryKey: ["movimentacoes-estoque", variables.pecaId],
			});
		},
	});
}
