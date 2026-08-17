import { useState } from "react";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "#/shared/components/ui/dialog";
import {
	useMarkAllNotificationsRead,
	useMarkNotificationRead,
	useMyNotifications,
	useUnreadNotificationCount,
} from "../hooks/use-notificacoes";

export function NotificationBell() {
	const [open, setOpen] = useState(false);
	const unreadQuery = useUnreadNotificationCount();
	const notificationsQuery = useMyNotifications();
	const markRead = useMarkNotificationRead();
	const markAllRead = useMarkAllNotificationsRead();

	const unreadCount = unreadQuery.data ?? 0;

	return (
		<Dialog open={open} onOpenChange={setOpen}>
			<DialogTrigger asChild>
				<Button variant="ghost" size="sm" className="relative">
					Notificações
					{unreadCount > 0 && (
						<Badge
							variant="destructive"
							className="-right-1 -top-1 absolute size-5 rounded-full p-0 text-[10px]"
						>
							{unreadCount > 9 ? "9+" : unreadCount}
						</Badge>
					)}
				</Button>
			</DialogTrigger>
			<DialogContent className="max-h-[70vh] max-w-md overflow-y-auto">
				<DialogHeader className="flex-row items-center justify-between">
					<DialogTitle>Notificações</DialogTitle>
					{unreadCount > 0 && (
						<Button
							variant="ghost"
							size="sm"
							onClick={() => markAllRead.mutate()}
						>
							Marcar todas como lidas
						</Button>
					)}
				</DialogHeader>

				<div className="space-y-2">
					{notificationsQuery.data?.map((notification) => (
						<button
							key={notification.id}
							type="button"
							className={`w-full rounded-md border p-3 text-left text-sm ${
								notification.read ? "opacity-60" : "bg-muted/50"
							}`}
							onClick={() => {
								if (!notification.read) markRead.mutate(notification.id);
							}}
						>
							<p className="font-medium">{notification.title}</p>
							<p className="text-muted-foreground">{notification.message}</p>
							<p className="mt-1 text-xs text-muted-foreground">
								{notification.createdAt.toLocaleString("pt-BR")}
							</p>
						</button>
					))}
					{notificationsQuery.data?.length === 0 && (
						<p className="py-6 text-center text-sm text-muted-foreground">
							Nenhuma notificação ainda.
						</p>
					)}
				</div>
			</DialogContent>
		</Dialog>
	);
}
