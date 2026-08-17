import { Link } from "@tanstack/react-router";
import type { User } from "better-auth";
import { motion, type Variants } from "framer-motion";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarHeader,
	useSidebar,
} from "#/shared/components/ui/sidebar";
import { Logo } from "./logo";
import { NavMain } from "./nav-main";
import { NavPromoCard } from "./nav-promo-card";
import { NavSecondary } from "./nav-secondary";
import { NavUser } from "./nav-user";

const headerVariants: Variants = {
	hidden: { opacity: 0, x: -20 },
	visible: {
		opacity: 1,
		x: 0,
		transition: { duration: 0.5, ease: "easeOut" },
	},
};

const footerVariants: Variants = {
	hidden: { opacity: 0, y: 20 },
	visible: {
		opacity: 1,
		y: 0,
		transition: { duration: 0.4, ease: "easeOut", delay: 0.6 },
	},
};

interface AppSidebarProps {
	user: User;
}

export function AppSidebar({ user }: AppSidebarProps) {
	const { state } = useSidebar();

	return (
		<Sidebar collapsible="icon">
			<SidebarHeader className="gap-0 p-0">
				<motion.div
					variants={headerVariants}
					initial="hidden"
					animate="visible"
				>
					<div className="flex h-12 items-center gap-2 px-3 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
						<Link to="/dashboard" className="flex min-w-0 items-center gap-2.5">
							<Logo
								variant={state === "collapsed" ? "compact" : "full"}
								className="h-5 w-auto shrink-0"
							/>
						</Link>
					</div>
				</motion.div>
			</SidebarHeader>

			<SidebarContent className="no-scrollbar justify-between group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:flex-col group-data-[collapsible=icon]:items-center">
				<NavMain />
				<div className="flex flex-col">
					<NavPromoCard />
					<NavSecondary />
				</div>
			</SidebarContent>

			<SidebarFooter className="group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:px-0">
				<motion.div
					variants={footerVariants}
					initial="hidden"
					animate="visible"
				>
					<NavUser user={user} />
				</motion.div>
			</SidebarFooter>
		</Sidebar>
	);
}
