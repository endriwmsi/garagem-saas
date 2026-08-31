import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	getInstanceSettings,
	getValorHoraCentavos,
} from "../server/get-instance-settings";
import { updateValorHora } from "../server/update-valor-hora";

export function useInstanceSettings(enabled = true) {
	return useQuery({
		queryKey: ["instance-settings"],
		queryFn: () => getInstanceSettings(),
		enabled,
	});
}

export function useValorHoraCentavos() {
	return useQuery({
		queryKey: ["valor-hora-centavos"],
		queryFn: () => getValorHoraCentavos(),
	});
}

export function useUpdateValorHora() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof updateValorHora>[0]["data"]) =>
			updateValorHora({ data }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["instance-settings"] });
			queryClient.invalidateQueries({ queryKey: ["valor-hora-centavos"] });
		},
	});
}
