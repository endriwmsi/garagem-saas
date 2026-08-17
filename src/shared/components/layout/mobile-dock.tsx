import { IconMenu2 } from "@tabler/icons-react";
import { Link, useRouterState } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { authClient } from "#/core/auth/client";
import { hasPermission } from "#/core/auth/permissions";
import {
	MEMBER_DOCK_ITEMS,
	SEAT_DOCK_ITEMS,
} from "#/domain/dashboard/lib/constants";
import { useMyPermissions } from "#/domain/roles/hooks/use-roles";
import { useSidebar } from "#/shared/components/ui/sidebar";
import { cn } from "#/shared/lib/utils";

export function MobileDock() {
	const pathname = useRouterState({ select: (s) => s.location.pathname });
	const { setOpenMobile } = useSidebar();
	const { data: session } = authClient.useSession();
	const isSeat = session?.user.accountType === "seat";
	const permissionsQuery = useMyPermissions();

	const items = isSeat
		? SEAT_DOCK_ITEMS.filter((item) => {
				if (!item.permission) return true;
				if (permissionsQuery.data?.isOwner) return true;
				return hasPermission(
					permissionsQuery.data?.permissions,
					item.permission,
				);
			})
		: MEMBER_DOCK_ITEMS;

	const isActive = (url: string) =>
		pathname === url || pathname.startsWith(`${url}/`);

	return (
		<div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] md:hidden">
			<motion.nav
				initial={{ y: 90, opacity: 0 }}
				animate={{ y: 0, opacity: 1 }}
				transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1], delay: 0.25 }}
				className="pointer-events-auto flex items-center gap-0.5 rounded-lg border border-border/60 bg-background/85 p-1.5 shadow-[0_8px_32px_-6px_rgb(0,0,0,0.2)] backdrop-blur-xl dark:shadow-[0_8px_32px_-6px_rgb(0,0,0,0.55)]"
			>
				{items.map((item) => {
					const active = isActive(item.url);
					return (
						<Link
							key={item.title}
							to={item.url}
							className="relative flex flex-col items-center justify-center gap-0.5 rounded-lg px-3.5 py-2 transition-transform active:scale-90"
						>
							{active && (
								<motion.div
									layoutId="mobile-dock-active"
									className="absolute inset-0 rounded-lg border border-primary/25 bg-primary/12"
									transition={{ type: "spring", stiffness: 420, damping: 34 }}
								/>
							)}
							{item.icon && (
								<item.icon
									className={cn(
										"relative z-10 size-5 transition-colors",
										active ? "text-primary" : "text-muted-foreground",
									)}
								/>
							)}
							<span
								className={cn(
									"relative z-10 text-[10px] font-medium leading-none transition-colors",
									active ? "text-primary" : "text-muted-foreground",
								)}
							>
								{item.title}
							</span>
						</Link>
					);
				})}

				<button
					type="button"
					onClick={() => setOpenMobile(true)}
					className="relative flex flex-col items-center justify-center gap-0.5 rounded-full px-3.5 py-2 text-muted-foreground transition-transform active:scale-90"
				>
					<IconMenu2 className="relative z-10 size-5" />
					<span className="relative z-10 text-[10px] font-medium leading-none">
						Menu
					</span>
				</button>
			</motion.nav>
		</div>
	);
}
