import { Bell } from "lucide-react";
import { useState } from "react";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "#/shared/components/ui/dropdown-menu";

import {
	useMarkAllNotificationsRead,
	useMarkNotificationRead,
	useMyNotifications,
	useUnreadNotificationCount,
} from "../hooks/use-notificacoes";

export function NotificationsDropdown() {
	const [isOpen, setIsOpen] = useState(false);
	const unreadQuery = useUnreadNotificationCount();
	const notificationsQuery = useMyNotifications();
	const markRead = useMarkNotificationRead();
	const markAllRead = useMarkAllNotificationsRead();

	const unreadCount = unreadQuery.data ?? 0;

	return (
		<DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
			<DropdownMenuTrigger asChild>
				<Button variant="ghost" size="sm" className="relative">
					<Bell className="h-4 w-4" />
					{unreadCount > 0 && (
						<Badge
							variant="destructive"
							className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full p-0 text-xs"
						>
							{unreadCount > 9 ? "9+" : unreadCount}
						</Badge>
					)}
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-80">
				<DropdownMenuLabel className="flex items-center justify-between">
					<span>Notificações</span>
					{unreadCount > 0 && (
						<Button
							variant="ghost"
							size="sm"
							onClick={() => markAllRead.mutate()}
						>
							Marcar todas como lidas
						</Button>
					)}
				</DropdownMenuLabel>
				<DropdownMenuSeparator />
				<div className="max-h-80 overflow-y-auto">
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
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
