import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createRole } from "../server/create-role";
import { deleteRole } from "../server/delete-role";
import { getMyPermissions } from "../server/get-my-permissions";
import { listRoles } from "../server/list-roles";
import { updateRole } from "../server/update-role";

export function useMyPermissions() {
	return useQuery({
		queryKey: ["my-permissions"],
		queryFn: () => getMyPermissions(),
		staleTime: 5 * 60 * 1000,
	});
}

export function useRoles() {
	return useQuery({
		queryKey: ["roles"],
		queryFn: () => listRoles(),
	});
}

export function useCreateRole() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof createRole>[0]["data"]) =>
			createRole({ data }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["roles"] });
		},
	});
}

export function useUpdateRole() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof updateRole>[0]["data"]) =>
			updateRole({ data }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["roles"] });
		},
	});
}

export function useDeleteRole() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => deleteRole({ data: { id } }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["roles"] });
		},
	});
}
