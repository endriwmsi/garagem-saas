import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createAnnouncement } from "../server/create-announcement";
import { deleteAnnouncement } from "../server/delete-announcement";
import {
	getActiveAnnouncements,
	listAnnouncements,
} from "../server/get-announcements";
import { getLatestAcoes } from "../server/get-latest-acoes";
import { getMetrics } from "../server/get-metrics";
import { getPodium } from "../server/get-podium";
import { updateAnnouncement } from "../server/update-announcement";

export function useDashboardMetrics() {
	return useQuery({
		queryKey: ["dashboard-metrics"],
		queryFn: () => getMetrics(),
	});
}

export function usePodium() {
	return useQuery({
		queryKey: ["dashboard-podium"],
		queryFn: () => getPodium(),
	});
}

export function useLatestAcoes() {
	return useQuery({
		queryKey: ["dashboard-latest-acoes"],
		queryFn: () => getLatestAcoes(),
	});
}

export function useActiveAnnouncements(options?: { enabled?: boolean }) {
	return useQuery({
		queryKey: ["announcements", "active"],
		queryFn: () => getActiveAnnouncements(),
		enabled: options?.enabled,
	});
}

export function useAnnouncements(options?: { enabled?: boolean }) {
	return useQuery({
		queryKey: ["announcements", "all"],
		queryFn: () => listAnnouncements(),
		enabled: options?.enabled,
	});
}

function invalidateAnnouncements(
	queryClient: ReturnType<typeof useQueryClient>,
) {
	queryClient.invalidateQueries({ queryKey: ["announcements"] });
}

export function useCreateAnnouncement() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof createAnnouncement>[0]["data"]) =>
			createAnnouncement({ data }),
		onSuccess: () => invalidateAnnouncements(queryClient),
	});
}

export function useUpdateAnnouncement() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (data: Parameters<typeof updateAnnouncement>[0]["data"]) =>
			updateAnnouncement({ data }),
		onSuccess: () => invalidateAnnouncements(queryClient),
	});
}

export function useDeleteAnnouncement() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => deleteAnnouncement({ data: { id } }),
		onSuccess: () => invalidateAnnouncements(queryClient),
	});
}
