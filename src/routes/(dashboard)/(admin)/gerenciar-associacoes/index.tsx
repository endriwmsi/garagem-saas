import { zodResolver } from "@hookform/resolvers/zod";
import { createFileRoute } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
	useAssociacoes,
	useCreateAssociacao,
	useDeleteAssociacao,
} from "#/domain/associacoes/hooks/use-associacoes";
import {
	type CreateAssociacaoInput,
	createAssociacaoSchema,
} from "#/domain/associacoes/schemas/associacao";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Button } from "#/shared/components/ui/button";
import { Card, CardContent } from "#/shared/components/ui/card";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "#/shared/components/ui/form";
import { Input } from "#/shared/components/ui/input";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/shared/components/ui/table";

export const Route = createFileRoute("/(dashboard)/(admin)/gerenciar-associacoes/")({
	head: () => ({
		meta: [
			{ title: "Associações — Abyo" },
			{
				name: "description",
				content:
					"Cadastro independente do catálogo, vinculável a um serviço opcionalmente.",
			},
		],
	}),
	component: AssociacoesPage,
});

function AssociacoesPage() {
	const associacoesQuery = useAssociacoes();
	const createAssociacao = useCreateAssociacao();
	const deleteAssociacao = useDeleteAssociacao();

	const form = useForm<CreateAssociacaoInput>({
		resolver: zodResolver(createAssociacaoSchema),
		defaultValues: { nome: "", cnpj: "" },
	});

	async function onSubmit(values: CreateAssociacaoInput) {
		try {
			await createAssociacao.mutateAsync(values);
			toast.success("Associação criada.");
			form.reset();
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao criar associação.",
			);
		}
	}

	return (
		<PageContainer>
			<PageHeader
				title="Associações"
				description="Cadastro independente do catálogo — pode ser vinculada a um serviço opcionalmente."
			/>

			<Card>
				<CardContent>
					<Form {...form}>
						<form
							onSubmit={form.handleSubmit(onSubmit)}
							className="flex items-end gap-3"
						>
							<FormField
								control={form.control}
								name="nome"
								render={({ field }) => (
									<FormItem className="flex-1">
										<FormLabel>Nome</FormLabel>
										<FormControl>
											<Input {...field} />
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
							<FormField
								control={form.control}
								name="cnpj"
								render={({ field }) => (
									<FormItem>
										<FormLabel>CNPJ</FormLabel>
										<FormControl>
											<Input placeholder="apenas números" {...field} />
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
							<Button type="submit" disabled={form.formState.isSubmitting}>
								Adicionar
							</Button>
						</form>
					</Form>
				</CardContent>
			</Card>

			<Card>
				<CardContent>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Nome</TableHead>
								<TableHead>CNPJ</TableHead>
								<TableHead />
							</TableRow>
						</TableHeader>
						<TableBody>
							{associacoesQuery.data?.map((associacao) => (
								<TableRow key={associacao.id}>
									<TableCell>{associacao.nome}</TableCell>
									<TableCell>{associacao.cnpj}</TableCell>
									<TableCell className="text-right">
										<Button
											variant="ghost"
											size="sm"
											onClick={async () => {
												try {
													await deleteAssociacao.mutateAsync(associacao.id);
													toast.success("Associação excluída.");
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
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</CardContent>
			</Card>
		</PageContainer>
	);
}
