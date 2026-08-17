import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getMyPrices } from "../server/get-my-prices";
import { listNetworkPrices } from "../server/list-network-prices";
import { listReferralPrices } from "../server/list-referral-prices";
import { setNetworkCostAdmin } from "../server/set-network-cost-admin";
import { setNetworkPricesAdmin } from "../server/set-network-prices-admin";
import { setReferralCostPrice } from "../server/set-referral-cost-price";

// Preço que o PRÓPRIO member paga por cada serviço — usado em
// `/solicitacoes/nova` e `/servicos` pra calcular quanto ele vai pagar (não
// existe mais tela de auto-edição desse valor; quem define é o indicador
// dele, via `/minha-rede`, um custo específico por indicado).
export function useMyPrices() {
	return useQuery({
		queryKey: ["my-prices"],
		queryFn: () => getMyPrices(),
	});
}

// Admin — preço de revenda de qualquer member da rede (ver `/rede`).
export function useNetworkPrices(serviceId: string | undefined) {
	return useQuery({
		queryKey: ["network-prices", serviceId],
		queryFn: () =>
			listNetworkPrices({ data: { serviceId: serviceId as string } }),
		enabled: Boolean(serviceId),
	});
}

export function useSetNetworkPrices() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof setNetworkPricesAdmin>[0]["data"]) =>
			setNetworkPricesAdmin({ data }),
		onSuccess: (_result, variables) => {
			queryClient.invalidateQueries({
				queryKey: ["network-prices", variables.serviceId],
			});
		},
	});
}

// Admin — custo de qualquer member da rede, sobrescrito diretamente (sem
// depender da revenda do indicador dele). Ver `set-network-cost-admin.ts`.
export function useSetNetworkCost() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof setNetworkCostAdmin>[0]["data"]) =>
			setNetworkCostAdmin({ data }),
		onSuccess: (_result, variables) => {
			queryClient.invalidateQueries({
				queryKey: ["network-prices", variables.serviceId],
			});
		},
	});
}

// Member — custo/revenda dos próprios indicados diretos (ver `/minha-rede`).
export function useReferralPrices(serviceId: string | undefined) {
	return useQuery({
		queryKey: ["referral-prices", serviceId],
		queryFn: () =>
			listReferralPrices({ data: { serviceId: serviceId as string } }),
		enabled: Boolean(serviceId),
	});
}

// Um member define o custo de CADA indicado direto individualmente (preço
// específico por pessoa, seção 5.7 revisada) — nunca o preço de revenda
// deles (decisão de cada um, quando ELE loga e define o custo dos PRÓPRIOS
// indicados).
export function useSetReferralCost() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof setReferralCostPrice>[0]["data"]) =>
			setReferralCostPrice({ data }),
		onSuccess: (_result, variables) => {
			queryClient.invalidateQueries({
				queryKey: ["referral-prices", variables.serviceId],
			});
		},
	});
}
