import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { MovimentacaoForm } from "#/domain/pecas/components/movimentacao-form";
import { PecaForm } from "#/domain/pecas/components/peca-form";
import {
	useMovimentacoesByPeca,
	usePeca,
	useTogglePecaActive,
	useUpdatePeca,
} from "#/domain/pecas/hooks/use-pecas";
import type { CreatePecaInput } from "#/domain/pecas/schemas/peca";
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
import { Separator } from "#/shared/components/ui/separator";

export const Route = createFileRoute(
	"/(dashboard)/gerenciar-pecas/$pecaId/",
)({
	head: () => ({
		meta: [
			{ title: "Editar peça — Garagem SaaS" },
			{
				name: "description",
				content: "Edite os dados da peça e o estoque.",
			},
		],
	}),
	component: EditarPecaPage,
});

function EditarPecaPage() {
	const { pecaId } = Route.useParams();
	const pecaQuery = usePeca(pecaId);
	const movimentacoesQuery = useMovimentacoesByPeca(pecaId);
	const updatePeca = useUpdatePeca();
	const togglePecaActive = useTogglePecaActive();

	if (pecaQuery.isPending) {
		return (
			<PageContainer>
				<p className="text-muted-foreground">Carregando…</p>
			</PageContainer>
		);
	}

	if (!pecaQuery.data) {
		return (
			<PageContainer>
				<p className="text-muted-foreground">Peça não encontrada.</p>
			</PageContainer>
		);
	}

	const peca = pecaQuery.data;

	const defaultValues: CreatePecaInput = {
		nome: peca.nome,
		codigo: peca.codigo ?? "",
		categoria: peca.categoria ?? "",
		precoCustoCentavos: peca.precoCustoCentavos,
		margemTipo: peca.margemTipo,
		margemValor: peca.margemValor,
	};

	return (
		<PageContainer className="max-w-3xl">
			<PageHeader
				title="Editar peça"
				actions={
					<div className="flex items-center gap-2">
						<Badge variant="outline">Saldo: {peca.saldo}</Badge>
						<Badge variant={peca.isActive ? "outline" : "secondary"}>
							{peca.isActive ? "Ativa" : "Inativa"}
						</Badge>
						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={togglePecaActive.isPending}
							onClick={async () => {
								try {
									await togglePecaActive.mutateAsync({
										id: pecaId,
										isActive: !peca.isActive,
									});
									toast.success(
										peca.isActive ? "Peça desativada." : "Peça ativada.",
									);
								} catch (error) {
									toast.error(
										error instanceof Error
											? error.message
											: "Falha ao alterar o status.",
									);
								}
							}}
						>
							{peca.isActive ? "Desativar" : "Ativar"}
						</Button>
					</div>
				}
			/>

			<PecaForm
				defaultValues={defaultValues}
				submitLabel="Salvar alterações"
				onSubmit={async (values) => {
					await updatePeca.mutateAsync({ ...values, id: pecaId });
				}}
			/>

			<Card>
				<CardHeader>
					<CardTitle className="text-base">Movimentação de estoque</CardTitle>
				</CardHeader>
				<CardContent className="space-y-4">
					<MovimentacaoForm pecaId={pecaId} />

					<Separator />

					{movimentacoesQuery.data?.length === 0 && (
						<p className="text-sm text-muted-foreground">
							Nenhuma movimentação registrada.
						</p>
					)}
					{movimentacoesQuery.data?.map((mov) => (
						<div
							key={mov.id}
							className="flex items-center justify-between py-1 text-sm"
						>
							<div className="flex items-center gap-2">
								<Badge
									variant={mov.tipo === "entrada" ? "outline" : "secondary"}
								>
									{mov.tipo === "entrada" ? "Entrada" : "Saída"}
								</Badge>
								<span>{mov.quantidade}</span>
								{mov.motivo && (
									<span className="text-muted-foreground">— {mov.motivo}</span>
								)}
							</div>
							<span className="text-xs text-muted-foreground">
								{mov.createdAt.toLocaleDateString("pt-BR")}
							</span>
						</div>
					))}
				</CardContent>
			</Card>
		</PageContainer>
	);
}
