import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { getUnreadNotificationCount } from "../server/get-unread-count";
import { listMyNotifications } from "../server/list-my-notifications";
import { markAllNotificationsRead } from "../server/mark-all-notifications-read";
import { markNotificationRead } from "../server/mark-notification-read";

export function useMyNotifications() {
	return useQuery({
		queryKey: ["my-notifications"],
		queryFn: () => listMyNotifications(),
		refetchInterval: 30_000,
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

function dismissedStorageKey(userId: string) {
	return `notifications-dismissed:${userId}`;
}

function readDismissedIds(userId: string): Set<string> {
	if (typeof window === "undefined") return new Set();
	try {
		const raw = window.localStorage.getItem(dismissedStorageKey(userId));
		return raw ? new Set(JSON.parse(raw)) : new Set();
	} catch {
		return new Set();
	}
}

// Dismiss é só preferência visual do stack de cards — não mexe em `read`
// no servidor, notificação dispensada continua aparecendo (como não lida)
// no dropdown até o usuário marcar como lida por lá.
export function useDismissedNotifications(userId: string) {
	const [dismissedIds, setDismissedIds] = useState<Set<string>>(() =>
		readDismissedIds(userId),
	);

	useEffect(() => {
		setDismissedIds(readDismissedIds(userId));
	}, [userId]);

	const dismiss = useCallback(
		(id: string) => {
			setDismissedIds((prev) => {
				const next = new Set(prev);
				next.add(id);
				window.localStorage.setItem(
					dismissedStorageKey(userId),
					JSON.stringify(Array.from(next)),
				);
				return next;
			});
		},
		[userId],
	);

	return { dismissedIds, dismiss };
}
