import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createAula } from "../server/create-aula";
import { deleteAula } from "../server/delete-aula";
import { listActiveAulas } from "../server/list-active-aulas";
import { listAulas } from "../server/list-aulas";
import { updateAula } from "../server/update-aula";

export function useAulas() {
	return useQuery({
		queryKey: ["aulas"],
		queryFn: () => listAulas(),
	});
}

export function useActiveAulas() {
	return useQuery({
		queryKey: ["aulas", "active"],
		queryFn: () => listActiveAulas(),
	});
}

export function useCreateAula() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof createAula>[0]["data"]) =>
			createAula({ data }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["aulas"] }),
	});
}

export function useUpdateAula() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof updateAula>[0]["data"]) =>
			updateAula({ data }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["aulas"] }),
	});
}

export function useDeleteAula() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => deleteAula({ data: { id } }),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: ["aulas"] }),
	});
}
