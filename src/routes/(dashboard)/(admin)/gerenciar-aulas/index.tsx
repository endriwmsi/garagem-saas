import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { getAulaColumns } from "#/domain/aulas/components/aula-columns";
import { AulaForm } from "#/domain/aulas/components/aula-form";
import { useAulas, useDeleteAula } from "#/domain/aulas/hooks/use-aulas";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Button } from "#/shared/components/ui/button";
import { Card, CardContent } from "#/shared/components/ui/card";
import { DataTable } from "#/shared/components/ui/data-table";
import {
	Dialog,
	DialogContent,
	DialogTrigger,
} from "#/shared/components/ui/dialog";

export const Route = createFileRoute("/(dashboard)/(admin)/gerenciar-aulas/")({
	head: () => ({
		meta: [
			{ title: "Gerenciar aulas — Abyo" },
			{
				name: "description",
				content: "Vídeos do YouTube exibidos na área de aprendizado.",
			},
		],
	}),
	component: GerenciarAulasPage,
});

function GerenciarAulasPage() {
	const aulasQuery = useAulas();
	const deleteAula = useDeleteAula();
	const [editingId, setEditingId] = useState<string | null>(null);
	const [dialogOpen, setDialogOpen] = useState(false);

	const editing =
		aulasQuery.data?.find((aula) => aula.id === editingId) ?? null;

	async function handleDelete(id: string) {
		try {
			await deleteAula.mutateAsync(id);
			toast.success("Vídeo excluído.");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Falha ao excluir.");
		}
	}

	const columns = getAulaColumns({
		onEdit: (id) => {
			setEditingId(id);
			setDialogOpen(true);
		},
		onDelete: handleDelete,
	});

	return (
		<PageContainer>
			<PageHeader
				title="Aulas"
				description="Vídeos do YouTube exibidos na área de aprendizado de members e seats."
				actions={
					<Dialog
						open={dialogOpen}
						onOpenChange={(open) => {
							setDialogOpen(open);
							if (!open) setEditingId(null);
						}}
					>
						<DialogTrigger asChild>
							<Button
								onClick={() => {
									setEditingId(null);
									setDialogOpen(true);
								}}
							>
								Novo vídeo
							</Button>
						</DialogTrigger>
						<DialogContent className="max-h-[85vh] max-w-lg overflow-y-auto">
							<AulaForm aula={editing} onDone={() => setDialogOpen(false)} />
						</DialogContent>
					</Dialog>
				}
			/>

			<Card>
				<CardContent>
					<DataTable
						columns={columns}
						data={aulasQuery.data ?? []}
						emptyMessage="Nenhum vídeo cadastrado."
					/>
				</CardContent>
			</Card>
		</PageContainer>
	);
}
