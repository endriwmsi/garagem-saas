import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ClienteForm } from "#/domain/clientes/components/cliente-form";
import { useCreateCliente } from "#/domain/clientes/hooks/use-clientes";
import type { CreateClienteInput } from "#/domain/clientes/schemas/cliente";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";

export const Route = createFileRoute(
	"/(dashboard)/gerenciar-clientes/novo/",
)({
	head: () => ({
		meta: [
			{ title: "Novo cliente — Garagem SaaS" },
			{
				name: "description",
				content: "Cadastre um novo cliente.",
			},
		],
	}),
	component: NovoClientePage,
});

const DEFAULT_VALUES: CreateClienteInput = {
	nome: "",
	email: "",
	telefone: "",
	documento: "",
	dataNascimento: "",
	street: "",
	number: "",
	complement: "",
	neighborhood: "",
	city: "",
	uf: "",
	cep: "",
};

function NovoClientePage() {
	const navigate = useNavigate();
	const createCliente = useCreateCliente();

	return (
		<PageContainer className="max-w-4xl">
			<PageHeader
				title="Novo cliente"
				description="Cadastre nome, contato e endereço do cliente."
			/>

			<ClienteForm
				defaultValues={DEFAULT_VALUES}
				submitLabel="Criar cliente"
				onSubmit={async (values) => {
					const cliente = await createCliente.mutateAsync(values);
					await navigate({
						to: "/gerenciar-clientes/$clienteId",
						params: { clienteId: cliente.id },
					});
				}}
			/>
		</PageContainer>
	);
}
