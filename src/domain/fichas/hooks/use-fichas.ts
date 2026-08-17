import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ListFichasSearch } from "../schemas/ficha";
import { getFichasForExtraction } from "../server/get-fichas-for-extraction";
import { listFichas } from "../server/list-fichas";
import { listPartnersForFichas } from "../server/list-partners-for-fichas";
import { listServicesForFichas } from "../server/list-services-for-fichas";
import { markFichasExtracted } from "../server/mark-fichas-extracted";
import {
	bulkUpdateFichaStatus,
	updateFichaStatus,
} from "../server/update-ficha-status";

export function useFichas(search: ListFichasSearch) {
	return useQuery({
		queryKey: ["fichas", search],
		queryFn: () => listFichas({ data: search }),
	});
}

export function useServicesForFichas() {
	return useQuery({
		queryKey: ["fichas", "services"],
		queryFn: () => listServicesForFichas(),
	});
}

export function usePartnersForFichas() {
	return useQuery({
		queryKey: ["fichas", "partners"],
		queryFn: () => listPartnersForFichas(),
	});
}

export function useGetFichasForExtraction() {
	return useMutation({
		mutationFn: (data: Parameters<typeof getFichasForExtraction>[0]["data"]) =>
			getFichasForExtraction({ data }),
	});
}

export function useMarkFichasExtracted() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof markFichasExtracted>[0]["data"]) =>
			markFichasExtracted({ data }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["fichas"] });
		},
	});
}

export function useUpdateFichaStatus() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof updateFichaStatus>[0]["data"]) =>
			updateFichaStatus({ data }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["fichas"] });
			// Mesma coluna (service_request_customer.status) exibida na tela de
			// solicitações — sem isso o detalhe de uma solicitação já aberto/em
			// cache fica com o status antigo depois de editar por aqui.
			queryClient.invalidateQueries({ queryKey: ["envios"] });
		},
	});
}

export function useBulkUpdateFichaStatus() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof bulkUpdateFichaStatus>[0]["data"]) =>
			bulkUpdateFichaStatus({ data }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["fichas"] });
			queryClient.invalidateQueries({ queryKey: ["envios"] });
		},
	});
}
