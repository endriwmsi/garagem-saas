import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { activateGatewayConfig } from "../server/activate-gateway-config";
import { deactivateGatewayConfig } from "../server/deactivate-gateway-config";
import { deleteGatewayConfig } from "../server/delete-gateway-config";
import { listGatewayConfigs } from "../server/list-gateway-configs";
import { saveGatewayConfig } from "../server/save-gateway-config";
import { testGatewayConnection } from "../server/test-gateway-connection";

const GATEWAY_CONFIGS_KEY = ["gateway-configs"];

export function useGatewayConfigs() {
	return useQuery({
		queryKey: GATEWAY_CONFIGS_KEY,
		queryFn: () => listGatewayConfigs(),
	});
}

export function useSaveGatewayConfig() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof saveGatewayConfig>[0]["data"]) =>
			saveGatewayConfig({ data }),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: GATEWAY_CONFIGS_KEY }),
	});
}

export function useTestGatewayConnection() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (provider: "woovi" | "asaas") =>
			testGatewayConnection({ data: provider }),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: GATEWAY_CONFIGS_KEY }),
	});
}

export function useActivateGatewayConfig() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (provider: "woovi" | "asaas") =>
			activateGatewayConfig({ data: provider }),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: GATEWAY_CONFIGS_KEY }),
	});
}

export function useDeactivateGatewayConfig() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (provider: "woovi" | "asaas") =>
			deactivateGatewayConfig({ data: provider }),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: GATEWAY_CONFIGS_KEY }),
	});
}

export function useDeleteGatewayConfig() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (provider: "woovi" | "asaas") =>
			deleteGatewayConfig({ data: provider }),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: GATEWAY_CONFIGS_KEY }),
	});
}
