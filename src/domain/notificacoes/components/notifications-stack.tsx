import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "#/shared/components/ui/button";
import { Card, CardContent } from "#/shared/components/ui/card";
import {
	useDismissedNotifications,
	useMyNotifications,
} from "../hooks/use-notificacoes";
import { playNotificationSound } from "../lib/play-notification-sound";

interface NotificationsStackProps {
	userId: string;
}

export function NotificationsStack({ userId }: NotificationsStackProps) {
	const notificationsQuery = useMyNotifications();
	const { dismissedIds, dismiss } = useDismissedNotifications(userId);

	const seenIdsRef = useRef<Set<string> | null>(null);
	useEffect(() => {
		const data = notificationsQuery.data;
		if (!data) return;

		const currentIds = new Set(data.map((notification) => notification.id));
		const seenIds = seenIdsRef.current;

		// Primeira carga só registra o baseline — não toca som pro que já existia.
		if (seenIds) {
			const hasNew = data.some((notification) => !seenIds.has(notification.id));
			if (hasNew) playNotificationSound();
		}
		seenIdsRef.current = currentIds;
	}, [notificationsQuery.data]);

	const notifications = (notificationsQuery.data ?? []).filter(
		(notification) => !notification.read && !dismissedIds.has(notification.id),
	);

	if (notifications.length === 0) return null;

	return (
		<div className="pointer-events-none fixed top-[3.7rem] right-4 z-50 flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-3">
			<AnimatePresence initial={false}>
				{notifications.map((notification) => (
					<motion.div
						key={notification.id}
						layout
						initial={{ opacity: 0, y: -12, scale: 0.98 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, x: 40, scale: 0.96 }}
						transition={{ duration: 0.25, ease: "easeOut" }}
						className="pointer-events-auto"
					>
						<Card className="relative border-primary/30 bg-card py-4 shadow-lg">
							<Button
								variant="ghost"
								size="icon"
								className="absolute top-2 right-2 size-7"
								onClick={() => dismiss(notification.id)}
							>
								<X className="size-4" />
							</Button>
							<CardContent className="flex flex-col gap-1 pr-8">
								<p className="font-semibold text-base">{notification.title}</p>
								<p className="text-muted-foreground text-sm">
									{notification.message}
								</p>
								<p className="mt-1 text-muted-foreground text-xs">
									{notification.createdAt.toLocaleString("pt-BR")}
								</p>
							</CardContent>
						</Card>
					</motion.div>
				))}
			</AnimatePresence>
		</div>
	);
}
