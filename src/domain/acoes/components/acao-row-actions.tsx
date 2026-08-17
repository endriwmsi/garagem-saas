import { Link } from "@tanstack/react-router";
import { Eye, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { DEFAULT_ACAO_DETAIL_SEARCH } from "#/domain/fichas/lib/default-acao-detail-search";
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
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "#/shared/components/ui/tooltip";
import type { AcaoRow } from "../types/acao";

export function AcaoRowActions({
	acao,
	onEdit,
	onDelete,
}: {
	acao: AcaoRow;
	onEdit: (id: string) => void;
	onDelete: (id: string) => void;
}) {
	const [confirming, setConfirming] = useState(false);

	return (
		<>
			<TooltipProvider delayDuration={200}>
				<div className="flex items-center justify-end gap-1">
					<Tooltip>
						<TooltipTrigger asChild>
							<Button variant="ghost" size="icon-sm" asChild>
								<Link
									to="/gerenciar-acoes/$acaoId"
									params={{ acaoId: acao.id }}
									search={DEFAULT_ACAO_DETAIL_SEARCH}
									aria-label="Ver clientes"
								>
									<Eye className="size-4" />
								</Link>
							</Button>
						</TooltipTrigger>
						<TooltipContent>Ver clientes</TooltipContent>
					</Tooltip>
					<Tooltip>
						<TooltipTrigger asChild>
							<Button
								variant="ghost"
								size="icon-sm"
								aria-label="Editar ação"
								onClick={() => onEdit(acao.id)}
							>
								<Pencil className="size-4 text-blue-600 dark:text-blue-400" />
							</Button>
						</TooltipTrigger>
						<TooltipContent>Editar ação</TooltipContent>
					</Tooltip>
					<Tooltip>
						<TooltipTrigger asChild>
							<Button
								variant="ghost"
								size="icon-sm"
								aria-label="Excluir ação"
								onClick={() => setConfirming(true)}
							>
								<Trash2 className="size-4 text-red-600 dark:text-red-400" />
							</Button>
						</TooltipTrigger>
						<TooltipContent>Excluir ação</TooltipContent>
					</Tooltip>
				</div>
			</TooltipProvider>

			<AlertDialog
				open={confirming}
				onOpenChange={(open) => !open && setConfirming(false)}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Excluir "{acao.nome}"?</AlertDialogTitle>
						<AlertDialogDescription>
							Esta ação é <strong>irreversível</strong>. Só é possível excluir
							campanhas sem envios vinculados — se houver, a exclusão será
							bloqueada.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancelar</AlertDialogCancel>
						<AlertDialogAction
							onClick={() => {
								onDelete(acao.id);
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
