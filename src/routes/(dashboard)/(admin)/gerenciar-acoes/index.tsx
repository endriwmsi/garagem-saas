import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { getAcaoColumns } from "#/domain/acoes/components/acao-columns";
import { AcaoForm } from "#/domain/acoes/components/acao-form";
import { OrgaoStatusLegend } from "#/domain/acoes/components/orgao-status-legend";
import { useAcoes, useDeleteAcao } from "#/domain/acoes/hooks/use-acoes";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Button } from "#/shared/components/ui/button";
import { DataTable } from "#/shared/components/ui/data-table";
import {
	Dialog,
	DialogContent,
	DialogTrigger,
} from "#/shared/components/ui/dialog";

export const Route = createFileRoute("/(dashboard)/(admin)/gerenciar-acoes/")({
	head: () => ({
		meta: [
			{ title: "Ações — Abyo" },
			{
				name: "description",
				content:
					"Campanhas e status de baixa por órgão de proteção ao crédito.",
			},
		],
	}),
	component: AcoesPage,
});

function AcoesPage() {
	const acoesQuery = useAcoes();
	const deleteAcao = useDeleteAcao();
	const [editingId, setEditingId] = useState<string | null>(null);
	const [dialogOpen, setDialogOpen] = useState(false);

	const editing =
		acoesQuery.data?.find((acao) => acao.id === editingId) ?? null;

	async function handleDelete(id: string) {
		try {
			await deleteAcao.mutateAsync(id);
			toast.success("Ação excluída.");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Falha ao excluir.");
		}
	}

	const columns = getAcaoColumns({
		onEdit: (id) => {
			setEditingId(id);
			setDialogOpen(true);
		},
		onDelete: handleDelete,
	});

	return (
		<PageContainer>
			<PageHeader
				title="Ações"
				description="Campanhas — status de baixa por órgão de proteção ao crédito"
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
								Nova ação
							</Button>
						</DialogTrigger>
						<DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
							<AcaoForm acao={editing} onDone={() => setDialogOpen(false)} />
						</DialogContent>
					</Dialog>
				}
			/>

			<div className="flex flex-col space-y-4">
				<OrgaoStatusLegend />
				<DataTable
					columns={columns}
					data={acoesQuery.data ?? []}
					emptyMessage="Nenhuma ação cadastrada."
				/>
			</div>
		</PageContainer>
	);
}
