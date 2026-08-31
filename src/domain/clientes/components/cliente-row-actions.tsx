import { Link } from "@tanstack/react-router";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import type { schema } from "#/core/db";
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

type Cliente = typeof schema.cliente.$inferSelect;

export function ClienteRowActions({
	cliente,
	onDelete,
}: {
	cliente: Cliente;
	onDelete: (id: string) => void;
}) {
	const [confirming, setConfirming] = useState(false);

	return (
		<>
			<div className="flex items-center justify-end gap-1">
				<Button variant="ghost" size="icon-sm" asChild>
					<Link
						to="/gerenciar-clientes/$clienteId"
						params={{ clienteId: cliente.id }}
						aria-label="Editar cliente"
					>
						<Pencil className="size-4 text-blue-600 dark:text-blue-400" />
					</Link>
				</Button>
				<Button
					variant="ghost"
					size="icon-sm"
					aria-label="Excluir cliente"
					onClick={() => setConfirming(true)}
				>
					<Trash2 className="size-4 text-red-600 dark:text-red-400" />
				</Button>
			</div>

			<AlertDialog
				open={confirming}
				onOpenChange={(open) => !open && setConfirming(false)}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Excluir "{cliente.nome}"?</AlertDialogTitle>
						<AlertDialogDescription>
							Esta ação é <strong>irreversível</strong>.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancelar</AlertDialogCancel>
						<AlertDialogAction
							onClick={() => {
								onDelete(cliente.id);
								setConfirming(false);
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
