import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updatePin } from "../server/update-pin";
import { updateRemuneracao } from "../server/update-remuneracao";

export function useUpdateRemuneracao() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof updateRemuneracao>[0]["data"]) =>
			updateRemuneracao({ data }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["seats"] }),
	});
}

export function useUpdatePin() {
	return useMutation({
		mutationFn: (data: Parameters<typeof updatePin>[0]["data"]) =>
			updatePin({ data }),
	});
}
