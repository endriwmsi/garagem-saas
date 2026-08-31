import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { AutomacaoForm } from "#/domain/automacoes/components/automacao-form";
import {
	useAutomacoes,
	useCreateAutomacao,
	useDeleteAutomacao,
	useUpdateAutomacao,
} from "#/domain/automacoes/hooks/use-automacoes";
import type { CreateAutomacaoInput } from "#/domain/automacoes/schemas/automacao";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "#/shared/components/ui/dialog";

export const Route = createFileRoute(
	"/(dashboard)/gerenciar-automacoes/",
)({
	head: () => ({
		meta: [
			{ title: "Automações — Garagem SaaS" },
			{
				name: "description",
				content:
					"Mensagens de WhatsApp automáticas por estágio ou aniversário.",
			},
		],
	}),
	component: GerenciarAutomacoesPage,
});

const DEFAULT_VALUES: CreateAutomacaoInput = {
	tipo: "estagio",
	estagioId: "",
	templateMensagem: "",
	ativo: true,
};

function GerenciarAutomacoesPage() {
	const automacoesQuery = useAutomacoes();
	const createAutomacao = useCreateAutomacao();
	const updateAutomacao = useUpdateAutomacao();
	const deleteAutomacao = useDeleteAutomacao();
	const [createOpen, setCreateOpen] = useState(false);
	const [editingId, setEditingId] = useState<string | null>(null);

	const editing = automacoesQuery.data?.find((a) => a.id === editingId);

	return (
		<PageContainer>
			<PageHeader
				title="Automações"
				description="Mensagens de WhatsApp automáticas por estágio ou aniversário."
				actions={
					<Dialog open={createOpen} onOpenChange={setCreateOpen}>
						<DialogTrigger asChild>
							<Button>Nova automação</Button>
						</DialogTrigger>
						<DialogContent>
							<DialogHeader>
								<DialogTitle>Nova automação</DialogTitle>
							</DialogHeader>
							<AutomacaoForm
								defaultValues={DEFAULT_VALUES}
								submitLabel="Criar"
								onSubmit={async (values) => {
									await createAutomacao.mutateAsync(values);
									setCreateOpen(false);
								}}
							/>
						</DialogContent>
					</Dialog>
				}
			/>

			<div className="space-y-3">
				{automacoesQuery.data?.length === 0 && (
					<p className="text-sm text-muted-foreground">
						Nenhuma automação configurada.
					</p>
				)}
				{automacoesQuery.data?.map((automacao) => (
					<Card key={automacao.id}>
						<CardHeader className="flex flex-row items-center justify-between">
							<CardTitle className="flex items-center gap-2 text-base">
								{automacao.tipo === "estagio"
									? `Estágio: ${automacao.estagioNome ?? "—"}`
									: "Aniversário do cliente"}
								<Badge variant={automacao.ativo ? "outline" : "secondary"}>
									{automacao.ativo ? "Ativa" : "Inativa"}
								</Badge>
							</CardTitle>
							<div className="flex items-center gap-2">
								<Dialog
									open={editingId === automacao.id}
									onOpenChange={(open) =>
										setEditingId(open ? automacao.id : null)
									}
								>
									<DialogTrigger asChild>
										<Button variant="outline" size="sm">
											Editar
										</Button>
									</DialogTrigger>
									<DialogContent>
										<DialogHeader>
											<DialogTitle>Editar automação</DialogTitle>
										</DialogHeader>
										{editing && (
											<AutomacaoForm
												defaultValues={{
													tipo: editing.tipo,
													estagioId: editing.estagioId ?? "",
													templateMensagem: editing.templateMensagem,
													ativo: editing.ativo,
												}}
												submitLabel="Salvar"
												onSubmit={async (values) => {
													await updateAutomacao.mutateAsync({
														...values,
														id: automacao.id,
													});
													setEditingId(null);
												}}
											/>
										)}
									</DialogContent>
								</Dialog>
								<Button
									variant="ghost"
									size="sm"
									onClick={async () => {
										try {
											await deleteAutomacao.mutateAsync(automacao.id);
											toast.success("Automação excluída.");
										} catch (error) {
											toast.error(
												error instanceof Error
													? error.message
													: "Falha ao excluir.",
											);
										}
									}}
								>
									Excluir
								</Button>
							</div>
						</CardHeader>
						<CardContent>
							<p className="whitespace-pre-wrap text-sm text-muted-foreground">
								{automacao.templateMensagem}
							</p>
						</CardContent>
					</Card>
				))}
			</div>
		</PageContainer>
	);
}
