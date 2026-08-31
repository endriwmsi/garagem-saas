import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createService } from "../server/create-service";
import { deleteService } from "../server/delete-service";
import { getService } from "../server/get-service";
import { listServices } from "../server/list-services";
import { reorderServices } from "../server/reorder-services";
import { toggleServiceActive } from "../server/toggle-service-active";
import { updateService } from "../server/update-service";

export function useServices() {
	return useQuery({
		queryKey: ["services"],
		queryFn: () => listServices(),
	});
}

export function useService(id: string | undefined) {
	return useQuery({
		queryKey: ["services", id],
		queryFn: () => getService({ data: id as string }),
		enabled: Boolean(id),
	});
}

export function useCreateService() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof createService>[0]["data"]) =>
			createService({ data }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["services"] }),
	});
}

export function useUpdateService() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof updateService>[0]["data"]) =>
			updateService({ data }),
		onSuccess: (_result, variables) => {
			queryClient.invalidateQueries({ queryKey: ["services"] });
			queryClient.invalidateQueries({ queryKey: ["services", variables.id] });
		},
	});
}

export function useToggleServiceActive() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: { id: string; isActive: boolean }) =>
			toggleServiceActive({ data }),
		onSuccess: (_result, variables) => {
			queryClient.invalidateQueries({ queryKey: ["services"] });
			queryClient.invalidateQueries({ queryKey: ["services", variables.id] });
		},
	});
}

export function useDeleteService() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => deleteService({ data: { id } }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["services"] }),
	});
}

export function useReorderServices() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (order: Array<{ id: string; order: number }>) =>
			reorderServices({ data: { order } }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["services"] }),
	});
}
