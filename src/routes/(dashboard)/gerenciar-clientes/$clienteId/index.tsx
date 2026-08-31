import { createFileRoute, Link } from "@tanstack/react-router";
import { Car, Plus } from "lucide-react";
import { ClienteForm } from "#/domain/clientes/components/cliente-form";
import {
	useCliente,
	useUpdateCliente,
} from "#/domain/clientes/hooks/use-clientes";
import type { CreateClienteInput } from "#/domain/clientes/schemas/cliente";
import { useVeiculosByCliente } from "#/domain/veiculos/hooks/use-veiculos";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Button } from "#/shared/components/ui/button";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";

export const Route = createFileRoute(
	"/(dashboard)/gerenciar-clientes/$clienteId/",
)({
	head: () => ({
		meta: [
			{ title: "Editar cliente — Garagem SaaS" },
			{
				name: "description",
				content: "Edite os dados do cliente.",
			},
		],
	}),
	component: EditarClientePage,
});

function EditarClientePage() {
	const { clienteId } = Route.useParams();
	const clienteQuery = useCliente(clienteId);
	const updateCliente = useUpdateCliente();
	const veiculosQuery = useVeiculosByCliente(clienteId);

	if (clienteQuery.isPending) {
		return (
			<PageContainer>
				<p className="text-muted-foreground">Carregando…</p>
			</PageContainer>
		);
	}

	if (!clienteQuery.data) {
		return (
			<PageContainer>
				<p className="text-muted-foreground">Cliente não encontrado.</p>
			</PageContainer>
		);
	}

	const cliente = clienteQuery.data;

	const defaultValues: CreateClienteInput = {
		nome: cliente.nome,
		email: cliente.email ?? "",
		telefone: cliente.telefone ?? "",
		documento: cliente.documento ?? "",
		dataNascimento: cliente.dataNascimento
			? new Date(cliente.dataNascimento).toISOString().slice(0, 10)
			: "",
		street: cliente.street ?? "",
		number: cliente.number ?? "",
		complement: cliente.complement ?? "",
		neighborhood: cliente.neighborhood ?? "",
		city: cliente.city ?? "",
		uf: cliente.uf ?? "",
		cep: cliente.cep ?? "",
	};

	return (
		<PageContainer className="max-w-4xl">
			<PageHeader title="Editar cliente" />

			<ClienteForm
				defaultValues={defaultValues}
				submitLabel="Salvar alterações"
				onSubmit={async (values) => {
					await updateCliente.mutateAsync({ ...values, id: clienteId });
				}}
			/>

			<Card>
				<CardHeader className="flex flex-row items-center justify-between">
					<CardTitle className="flex items-center gap-2 text-base">
						<Car className="size-4 text-primary" />
						Veículos
					</CardTitle>
					<Button asChild variant="outline" size="sm">
						<Link
							to="/gerenciar-veiculos/novo"
							search={{ clienteId }}
							className="gap-1"
						>
							<Plus className="size-4" />
							Novo veículo
						</Link>
					</Button>
				</CardHeader>
				<CardContent className="space-y-2">
					{veiculosQuery.data?.length === 0 && (
						<p className="text-sm text-muted-foreground">
							Nenhum veículo cadastrado para este cliente.
						</p>
					)}
					{veiculosQuery.data?.map((veiculo) => (
						<Link
							key={veiculo.id}
							to="/gerenciar-veiculos/$veiculoId"
							params={{ veiculoId: veiculo.id }}
							className="flex items-center justify-between rounded-md border p-3 text-sm hover:bg-muted/50"
						>
							<span className="font-medium">{veiculo.placa}</span>
							<span className="text-muted-foreground">
								{veiculo.modelo}
								{veiculo.marca ? ` (${veiculo.marca})` : ""}
							</span>
						</Link>
					))}
				</CardContent>
			</Card>
		</PageContainer>
	);
}
