import { Link } from "@tanstack/react-router";
import { MoreHorizontal } from "lucide-react";
import { useState } from "react";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "#/shared/components/ui/alert-dialog";
import { Button } from "#/shared/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "#/shared/components/ui/dropdown-menu";
import type { MemberActions } from "../types/member";
import type { Member } from "./member-columns";

export function MemberRowActions({
	member,
	actions,
}: {
	member: Member;
	actions: MemberActions;
}) {
	const [confirming, setConfirming] = useState<
		"reject" | "ban" | "unban" | "delete" | null
	>(null);

	return (
		<>
			<div className="flex items-center justify-end gap-2">
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<Button variant="outline" size="icon" className="size-8">
							<MoreHorizontal className="size-4" />
							<span className="sr-only">Ações</span>
						</Button>
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end">
						<DropdownMenuItem asChild>
							<Link
								to="/gerenciar-usuarios/$userId"
								params={{ userId: member.id }}
							>
								Ver perfil
							</Link>
						</DropdownMenuItem>
						{!member.approved && !member.banned && (
							<DropdownMenuItem onSelect={() => setConfirming("reject")}>
								Rejeitar
							</DropdownMenuItem>
						)}
						{member.approved && !member.banned && (
							<DropdownMenuItem onSelect={() => setConfirming("ban")}>
								Banir
							</DropdownMenuItem>
						)}
						{member.banned && (
							<DropdownMenuItem onSelect={() => setConfirming("unban")}>
								Desbanir
							</DropdownMenuItem>
						)}
						<DropdownMenuItem
							variant="destructive"
							onSelect={() => setConfirming("delete")}
						>
							Excluir
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
			</div>

			<AlertDialog
				open={confirming === "reject"}
				onOpenChange={(open) => !open && setConfirming(null)}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Rejeitar cadastro?</AlertDialogTitle>
						<AlertDialogDescription>
							{member.name} não poderá acessar a plataforma. Esta ação pode ser
							revertida depois em Roles.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancelar</AlertDialogCancel>
						<AlertDialogAction
							onClick={() => {
								actions.onReject(member.id);
								setConfirming(null);
							}}
						>
							Rejeitar
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>

			<AlertDialog
				open={confirming === "ban"}
				onOpenChange={(open) => !open && setConfirming(null)}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Banir usuário?</AlertDialogTitle>
						<AlertDialogDescription>
							{member.name} perderá o acesso à plataforma imediatamente.
							Reverter isso depois exige ação manual de um seat.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancelar</AlertDialogCancel>
						<AlertDialogAction
							onClick={() => {
								actions.onBan(member.id);
								setConfirming(null);
							}}
						>
							Banir
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>

			<AlertDialog
				open={confirming === "unban"}
				onOpenChange={(open) => !open && setConfirming(null)}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Desbanir usuário?</AlertDialogTitle>
						<AlertDialogDescription>
							{member.name} recupera o acesso à plataforma imediatamente.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancelar</AlertDialogCancel>
						<AlertDialogAction
							onClick={() => {
								actions.onUnban(member.id);
								setConfirming(null);
							}}
						>
							Desbanir
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>

			<AlertDialog
				open={confirming === "delete"}
				onOpenChange={(open) => !open && setConfirming(null)}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Excluir usuário?</AlertDialogTitle>
						<AlertDialogDescription>
							Esta ação é <strong>irreversível</strong>. {member.name} e todos
							os dados associados à conta serão permanentemente removidos. Se
							este usuário tiver histórico de envios, comissões ou saques, a
							exclusão será bloqueada — bana-o nesse caso.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancelar</AlertDialogCancel>
						<AlertDialogAction
							onClick={() => {
								actions.onDelete(member.id);
								setConfirming(null);
							}}
							className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
						>
							Excluir permanentemente
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
}
