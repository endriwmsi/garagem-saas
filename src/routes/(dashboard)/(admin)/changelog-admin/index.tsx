import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ChangelogForm } from "#/domain/changelog/components/changelog-form";
import {
	useChangelogs,
	useDeleteChangelog,
} from "#/domain/changelog/hooks/use-changelog";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import { Card, CardContent } from "#/shared/components/ui/card";
import {
	Dialog,
	DialogContent,
	DialogTrigger,
} from "#/shared/components/ui/dialog";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/shared/components/ui/table";

export const Route = createFileRoute("/(dashboard)/(admin)/changelog-admin/")({
	head: () => ({
		meta: [
			{ title: "Changelog — Abyo" },
			{
				name: "description",
				content: "Novidades publicadas para os usuários da plataforma.",
			},
		],
	}),
	component: ChangelogAdminPage,
});

function ChangelogAdminPage() {
	const changelogsQuery = useChangelogs();
	const deleteChangelog = useDeleteChangelog();
	const [editingId, setEditingId] = useState<string | null>(null);
	const [dialogOpen, setDialogOpen] = useState(false);

	const editing = changelogsQuery.data?.find((c) => c.id === editingId) ?? null;

	async function handleDelete(id: string) {
		try {
			await deleteChangelog.mutateAsync(id);
			toast.success("Changelog excluído.");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Falha ao excluir.");
		}
	}

	return (
		<PageContainer>
			<PageHeader
				title="Changelog"
				description="Novidades publicadas para os usuários da plataforma."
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
								Novo changelog
							</Button>
						</DialogTrigger>
						<DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
							<ChangelogForm
								changelog={editing}
								onDone={() => setDialogOpen(false)}
							/>
						</DialogContent>
					</Dialog>
				}
			/>

			<Card>
				<CardContent>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Título</TableHead>
								<TableHead>Status</TableHead>
								<TableHead>Publicado em</TableHead>
								<TableHead />
							</TableRow>
						</TableHeader>
						<TableBody>
							{changelogsQuery.data?.map((entry) => (
								<TableRow key={entry.id}>
									<TableCell className="font-medium">{entry.title}</TableCell>
									<TableCell>
										<Badge variant={entry.published ? "secondary" : "outline"}>
											{entry.published ? "Publicado" : "Rascunho"}
										</Badge>
									</TableCell>
									<TableCell>
										{entry.publishedAt
											? entry.publishedAt.toLocaleDateString("pt-BR")
											: "—"}
									</TableCell>
									<TableCell className="space-x-2 text-right">
										<Button
											variant="ghost"
											size="sm"
											onClick={() => {
												setEditingId(entry.id);
												setDialogOpen(true);
											}}
										>
											Editar
										</Button>
										<Button
											variant="ghost"
											size="sm"
											onClick={() => handleDelete(entry.id)}
										>
											Excluir
										</Button>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>

					{changelogsQuery.data?.length === 0 && (
						<p className="py-6 text-center text-sm text-muted-foreground">
							Nenhum changelog cadastrado.
						</p>
					)}
				</CardContent>
			</Card>
		</PageContainer>
	);
}
