import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "#/shared/components/ui/button";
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
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/shared/components/ui/select";
import { useCreateMovimentacao } from "../hooks/use-pecas";
import {
	type CreateMovimentacaoInput,
	createMovimentacaoSchema,
} from "../schemas/peca";

export function MovimentacaoForm({ pecaId }: { pecaId: string }) {
	const createMovimentacao = useCreateMovimentacao();

	const form = useForm<CreateMovimentacaoInput>({
		resolver: zodResolver(createMovimentacaoSchema),
		defaultValues: { pecaId, tipo: "entrada", quantidade: 1, motivo: "" },
	});

	async function handleSubmit(values: CreateMovimentacaoInput) {
		try {
			await createMovimentacao.mutateAsync(values);
			toast.success("Movimentação registrada.");
			form.reset({ pecaId, tipo: "entrada", quantidade: 1, motivo: "" });
		} catch (error) {
			toast.error(
				error instanceof Error
					? error.message
					: "Falha ao registrar a movimentação.",
			);
		}
	}

	return (
		<Form {...form}>
			<form
				onSubmit={form.handleSubmit(handleSubmit)}
				className="grid grid-cols-4 gap-3"
			>
				<FormField
					control={form.control}
					name="tipo"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Tipo</FormLabel>
							<Select onValueChange={field.onChange} value={field.value}>
								<FormControl>
									<SelectTrigger className="w-full">
										<SelectValue />
									</SelectTrigger>
								</FormControl>
								<SelectContent>
									<SelectItem value="entrada">Entrada</SelectItem>
									<SelectItem value="saida">Saída</SelectItem>
								</SelectContent>
							</Select>
							<FormMessage />
						</FormItem>
					)}
				/>

				<FormField
					control={form.control}
					name="quantidade"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Quantidade</FormLabel>
							<FormControl>
								<Input
									type="number"
									min={1}
									value={field.value}
									onChange={(event) =>
										field.onChange(Number(event.target.value))
									}
								/>
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<div className="col-span-2">
					<FormField
						control={form.control}
						name="motivo"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Motivo (opcional)</FormLabel>
								<FormControl>
									<Input placeholder="ex: compra do fornecedor X" {...field} />
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
				</div>

				<div className="col-span-4 flex justify-end">
					<Button type="submit" disabled={form.formState.isSubmitting}>
						Registrar movimentação
					</Button>
				</div>
			</form>
		</Form>
	);
}
