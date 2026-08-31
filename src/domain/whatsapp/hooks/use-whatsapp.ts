import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { activateWhatsAppConfig } from "../server/activate-config";
import { getWhatsAppConfigStatus } from "../server/get-config-status";
import { saveWhatsAppConfig } from "../server/save-config";
import { sendTestMessage } from "../server/send-test-message";
import { testWhatsAppConnection } from "../server/test-connection";

export function useWhatsAppConfigStatus() {
	return useQuery({
		queryKey: ["whatsapp-config-status"],
		queryFn: () => getWhatsAppConfigStatus(),
	});
}

function invalidateStatus(queryClient: ReturnType<typeof useQueryClient>) {
	queryClient.invalidateQueries({ queryKey: ["whatsapp-config-status"] });
}

export function useSaveWhatsAppConfig() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof saveWhatsAppConfig>[0]["data"]) =>
			saveWhatsAppConfig({ data }),
		onSuccess: () => invalidateStatus(queryClient),
	});
}

export function useTestWhatsAppConnection() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof testWhatsAppConnection>[0]["data"]) =>
			testWhatsAppConnection({ data }),
		onSuccess: () => invalidateStatus(queryClient),
	});
}

export function useActivateWhatsAppConfig() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof activateWhatsAppConfig>[0]["data"]) =>
			activateWhatsAppConfig({ data }),
		onSuccess: () => invalidateStatus(queryClient),
	});
}

export function useSendTestMessage() {
	return useMutation({
		mutationFn: (data: Parameters<typeof sendTestMessage>[0]["data"]) =>
			sendTestMessage({ data }),
	});
}
