import { useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "#/core/auth/client";
import { Button } from "#/shared/components/ui/button";

export function LogoutButton() {
	const navigate = useNavigate();

	async function handleLogout() {
		await authClient.signOut();
		toast.success("Sessão encerrada.");
		await navigate({ to: "/login" });
	}

	return (
		<Button variant="ghost" size="sm" onClick={handleLogout}>
			<LogOut className="size-4" />
			Sair
		</Button>
	);
}
