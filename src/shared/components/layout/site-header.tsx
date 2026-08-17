import { Link } from "@tanstack/react-router";
import type { User } from "better-auth";
import { motion } from "framer-motion";
import { NotificationsDropdown } from "#/domain/notificacoes/components/notifications-dropdown";
import {
	Avatar,
	AvatarFallback,
	AvatarImage,
} from "#/shared/components/ui/avatar";
import { SidebarTrigger } from "#/shared/components/ui/sidebar";
import { getUserInitials } from "#/shared/lib/utils";
import { ModeToggle } from "./mode-toggle";
import { PageSearch } from "./page-search";

interface SiteHeaderProps {
	user: User;
}

export function SiteHeader({ user }: SiteHeaderProps) {
	const userInitials = getUserInitials(user.name);

	return (
		<motion.header
			initial={{ opacity: 0, y: -10 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.5, ease: "easeOut", delay: 0.2 }}
			className="flex h-[3.2rem] shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear"
		>
			<div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
				<SidebarTrigger className="-ml-1" />

				<PageSearch />

				<div className="ml-auto flex items-center gap-2">
					<ModeToggle />
					<NotificationsDropdown />
					<Link to="/configuracoes" className="rounded-full">
						<Avatar className="h-8 w-8 cursor-pointer hover:opacity-80 transition-opacity">
							{user.image && (
								<AvatarImage
									src={user.image}
									alt={user.name}
									className="object-cover object-center"
								/>
							)}
							<AvatarFallback>{userInitials}</AvatarFallback>
						</Avatar>
					</Link>
				</div>
			</div>
		</motion.header>
	);
}
