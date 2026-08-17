import { Link, useNavigate } from "@tanstack/react-router";
import type { User } from "better-auth";
import { ChevronUp, LogOut, Settings } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "#/core/auth/client";
import {
	Avatar,
	AvatarFallback,
	AvatarImage,
} from "#/shared/components/ui/avatar";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "#/shared/components/ui/dropdown-menu";
import {
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	useSidebar,
} from "#/shared/components/ui/sidebar";
import { getUserInitials } from "#/shared/lib/utils";

interface NavUserProps {
	user: User;
}

export function NavUser({ user }: NavUserProps) {
	const { isMobile } = useSidebar();
	const navigate = useNavigate();

	const handleSignOut = async () => {
		await authClient.signOut({
			fetchOptions: {
				onSuccess: () => {
					navigate({
						to: "/",
					});
					toast.success("Desconectado com sucesso.");
				},
				onError: ({ error }) => {
					toast.error(error.message);
				},
			},
		});
	};

	return (
		<SidebarMenu className="bg-linear-to-br from-primary/12 to-card dark:from-primary/12 dark:to-card rounded-lg border group-data-[collapsible=icon]:w-auto group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:border-transparent group-data-[collapsible=icon]:bg-none group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:shadow-none">
			<SidebarMenuItem>
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<SidebarMenuButton
							size="lg"
							className="data-[state=open]:bg-linear-to-br from-primary/12 to-card dark:from-primary/12 dark:to-card data-[state=open]:text-sidebar-accent-foreground rounded-lg transition-all hover:bg-linear-to-tl hover:from-primary/12 hover:to-card hover:dark:from-primary/12 hover:dark:to-card group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:rounded-full group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:bg-none group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:hover:bg-transparent group-data-[collapsible=icon]:hover:bg-none group-data-[collapsible=icon]:active:bg-transparent group-data-[collapsible=icon]:data-[state=open]:bg-transparent group-data-[collapsible=icon]:data-[state=open]:bg-none group-data-[collapsible=icon]:data-[state=open]:hover:bg-transparent group-data-[collapsible=icon]:data-[state=open]:hover:bg-none"
						>
							<Avatar className="size-8 shrink-0">
								{user.image && (
									<AvatarImage
										src={user.image}
										alt={user.name}
										className="object-cover object-center"
									/>
								)}
								<AvatarFallback>{getUserInitials(user.name)}</AvatarFallback>
							</Avatar>
							<div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
								<span className="truncate font-medium">{user.name}</span>
								<span className="text-muted-foreground truncate text-xs">
									{user.email}
								</span>
							</div>
							<ChevronUp className="ml-auto size-4 group-data-[collapsible=icon]:hidden" />
						</SidebarMenuButton>
					</DropdownMenuTrigger>

					<DropdownMenuContent
						className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
						side={isMobile ? "bottom" : "right"}
						align="end"
						sideOffset={4}
					>
						<DropdownMenuLabel className="p-0 font-normal">
							<div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
								<Avatar className="size-8 rounded-lg">
									{user.image && (
										<AvatarImage
											src={user.image}
											alt={user.name}
											className="object-cover object-center"
										/>
									)}
									<AvatarFallback className="rounded-lg">
										{getUserInitials(user.name)}
									</AvatarFallback>
								</Avatar>
								<div className="grid flex-1 text-left text-sm leading-tight">
									<span className="truncate font-medium">{user.name}</span>
									<span className="text-muted-foreground truncate text-xs">
										{user.email}
									</span>
								</div>
							</div>
						</DropdownMenuLabel>
						<DropdownMenuSeparator />
						<DropdownMenuGroup>
							<DropdownMenuItem asChild>
								<Link to="/configuracoes">
									<Settings className="h-4 w-4" />
									Configurações
								</Link>
							</DropdownMenuItem>
						</DropdownMenuGroup>
						<DropdownMenuSeparator />
						<DropdownMenuItem onClick={handleSignOut}>
							<LogOut />
							Sair
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			</SidebarMenuItem>
		</SidebarMenu>
	);
}
