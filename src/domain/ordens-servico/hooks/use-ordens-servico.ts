import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ListOrdensServicoSearch } from "../schemas/ordem-servico";
import { avancarEtapaKiosk } from "../server/avancar-etapa-kiosk";
import { createOrdemServico } from "../server/create-ordem-servico";
import {
	getFaturamentoStats,
	getOrdensServicoStats,
} from "../server/get-dashboard-stats";
import { getOrdemServico, listEstagios } from "../server/get-ordem-servico";
import { listOrdensServico } from "../server/list-ordens-servico";
import { listPainelMecanicos } from "../server/list-painel-mecanicos";
import { updateDetalhes } from "../server/update-detalhes";
import { updateEstagio } from "../server/update-estagio";

export function useOrdensServico(search: ListOrdensServicoSearch) {
	return useQuery({
		queryKey: ["ordens-servico", search],
		queryFn: () => listOrdensServico({ data: search }),
	});
}

export function useOrdemServico(id: string | undefined) {
	return useQuery({
		queryKey: ["ordens-servico", id],
		queryFn: () => getOrdemServico({ data: id as string }),
		enabled: Boolean(id),
	});
}

export function useEstagios() {
	return useQuery({
		queryKey: ["estagios-funil"],
		queryFn: () => listEstagios(),
	});
}

export function useOrdensServicoStats(options?: { enabled?: boolean }) {
	return useQuery({
		queryKey: ["ordens-servico", "stats"],
		queryFn: () => getOrdensServicoStats(),
		enabled: options?.enabled,
	});
}

export function useFaturamentoStats(options?: { enabled?: boolean }) {
	return useQuery({
		queryKey: ["ordens-servico", "faturamento"],
		queryFn: () => getFaturamentoStats(),
		enabled: options?.enabled,
	});
}

export function useCreateOrdemServico() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof createOrdemServico>[0]["data"]) =>
			createOrdemServico({ data }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["ordens-servico"] });
			queryClient.invalidateQueries({ queryKey: ["pecas"] });
		},
	});
}

export function useUpdateDetalhes() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof updateDetalhes>[0]["data"]) =>
			updateDetalhes({ data }),
		onSuccess: (_result, variables) => {
			queryClient.invalidateQueries({
				queryKey: ["ordens-servico", variables.id],
			});
		},
	});
}

export function useUpdateEstagio() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof updateEstagio>[0]["data"]) =>
			updateEstagio({ data }),
		onSuccess: (_result, variables) => {
			queryClient.invalidateQueries({ queryKey: ["ordens-servico"] });
			queryClient.invalidateQueries({
				queryKey: ["ordens-servico", variables.id],
			});
		},
	});
}

export function usePainelMecanicos() {
	return useQuery({
		queryKey: ["painel-mecanicos"],
		queryFn: () => listPainelMecanicos(),
		refetchInterval: 20_000,
	});
}

export function useAvancarEtapaKiosk() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof avancarEtapaKiosk>[0]["data"]) =>
			avancarEtapaKiosk({ data }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["painel-mecanicos"] });
			queryClient.invalidateQueries({ queryKey: ["ordens-servico"] });
		},
	});
}
