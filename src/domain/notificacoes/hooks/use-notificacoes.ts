import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getUnreadNotificationCount } from "../server/get-unread-count";
import { listMyNotifications } from "../server/list-my-notifications";
import { markAllNotificationsRead } from "../server/mark-all-notifications-read";
import { markNotificationRead } from "../server/mark-notification-read";

export function useMyNotifications() {
	return useQuery({
		queryKey: ["my-notifications"],
		queryFn: () => listMyNotifications(),
	});
}

export function useUnreadNotificationCount() {
	return useQuery({
		queryKey: ["unread-notification-count"],
		queryFn: () => getUnreadNotificationCount(),
		refetchInterval: 60_000,
	});
}

export function useMarkNotificationRead() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => markNotificationRead({ data: { id } }),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["my-notifications"] });
			queryClient.invalidateQueries({
				queryKey: ["unread-notification-count"],
			});
		},
	});
}

export function useMarkAllNotificationsRead() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: () => markAllNotificationsRead(),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: ["my-notifications"] });
			queryClient.invalidateQueries({
				queryKey: ["unread-notification-count"],
			});
		},
	});
}
