import { IconSearch } from "@tabler/icons-react";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { authClient } from "#/core/auth/client";
import { hasPermission } from "#/core/auth/permissions";
import {
	MEMBER_NAV_ITEMS,
	SEAT_NAV_ITEMS,
} from "#/domain/dashboard/lib/constants";
import { useMyPermissions } from "#/domain/roles/hooks/use-roles";
import { Button } from "#/shared/components/ui/button";
import {
	CommandDialog,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
	CommandShortcut,
} from "#/shared/components/ui/command";

export function PageSearch() {
	const [open, setOpen] = useState(false);
	const navigate = useNavigate();

	const { data: session } = authClient.useSession();
	const isSeat = session?.user.accountType === "seat";
	const permissionsQuery = useMyPermissions();

	const items = isSeat
		? SEAT_NAV_ITEMS.filter((item) => {
				if (!item.permission) return true;
				if (permissionsQuery.data?.isOwner) return true;
				return hasPermission(
					permissionsQuery.data?.permissions,
					item.permission,
				);
			})
		: MEMBER_NAV_ITEMS;

	useEffect(() => {
		function onKeyDown(event: KeyboardEvent) {
			if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
				event.preventDefault();
				setOpen((prev) => !prev);
			}
		}
		document.addEventListener("keydown", onKeyDown);
		return () => document.removeEventListener("keydown", onKeyDown);
	}, []);

	function goTo(url: string) {
		setOpen(false);
		navigate({ to: url });
	}

	return (
		<>
			<Button
				variant="outline"
				size="sm"
				className="justify-center gap-2 text-muted-foreground sm:w-56 sm:justify-start"
				onClick={() => setOpen(true)}
			>
				<IconSearch className="h-4 w-4" />
				<span className="text-sm sm:inline">Buscar páginas...</span>
				<CommandShortcut className="ml-auto sm:inline">Ctrl K</CommandShortcut>
			</Button>
			<CommandDialog
				open={open}
				onOpenChange={setOpen}
				title="Buscar páginas"
				description="Navegue rapidamente para qualquer página da plataforma."
			>
				<CommandInput placeholder="Buscar páginas..." />
				<CommandList>
					<CommandEmpty>Nenhuma página encontrada.</CommandEmpty>
					<CommandGroup heading="Páginas">
						{items.map((item) => (
							<CommandItem
								key={item.url}
								value={item.title}
								onSelect={() => goTo(item.url)}
							>
								{item.icon && <item.icon />}
								<span>{item.title}</span>
							</CommandItem>
						))}
					</CommandGroup>
				</CommandList>
			</CommandDialog>
		</>
	);
}
