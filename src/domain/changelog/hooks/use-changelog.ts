import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createChangelog } from "../server/create-changelog";
import { deleteChangelog } from "../server/delete-changelog";
import { getChangelogStatus } from "../server/get-changelog-status";
import { listChangelogs } from "../server/list-changelogs";
import { listPublishedChangelogs } from "../server/list-published-changelogs";
import { markChangelogSeen } from "../server/mark-changelog-seen";
import { updateChangelog } from "../server/update-changelog";

export function useChangelogs() {
	return useQuery({
		queryKey: ["changelogs"],
		queryFn: () => listChangelogs(),
	});
}

export function usePublishedChangelogs() {
	return useQuery({
		queryKey: ["published-changelogs"],
		queryFn: () => listPublishedChangelogs(),
	});
}

export function useChangelogStatus() {
	return useQuery({
		queryKey: ["changelog-status"],
		queryFn: () => getChangelogStatus(),
	});
}

export function useCreateChangelog() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof createChangelog>[0]["data"]) =>
			createChangelog({ data }),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: ["changelogs"] }),
	});
}

export function useUpdateChangelog() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof updateChangelog>[0]["data"]) =>
			updateChangelog({ data }),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: ["changelogs"] }),
	});
}

export function useDeleteChangelog() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => deleteChangelog({ data: { id } }),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: ["changelogs"] }),
	});
}

export function useMarkChangelogSeen() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: () => markChangelogSeen(),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["changelog-status"] });
		},
	});
}
