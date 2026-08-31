import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useEstagios } from "#/domain/ordens-servico/hooks/use-ordens-servico";
import { Button } from "#/shared/components/ui/button";
import { Checkbox } from "#/shared/components/ui/checkbox";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "#/shared/components/ui/form";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/shared/components/ui/select";
import { Textarea } from "#/shared/components/ui/textarea";
import {
	type CreateAutomacaoInput,
	createAutomacaoSchema,
} from "../schemas/automacao";

const PLACEHOLDERS_ESTAGIO =
	"{{cliente}}, {{veiculo}}, {{placa}}, {{descricaoAprovacao}}, {{valorTotal}}";
const PLACEHOLDERS_ANIVERSARIO = "{{cliente}}";

export function AutomacaoForm({
	defaultValues,
	onSubmit,
	submitLabel,
}: {
	defaultValues: CreateAutomacaoInput;
	onSubmit: (values: CreateAutomacaoInput) => Promise<void>;
	submitLabel: string;
}) {
	const estagiosQuery = useEstagios();
	const form = useForm<CreateAutomacaoInput>({
		resolver: zodResolver(createAutomacaoSchema),
		defaultValues,
	});

	const tipo = form.watch("tipo");

	async function handleSubmit(values: CreateAutomacaoInput) {
		try {
			await onSubmit(values);
			toast.success("Automação salva.");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Falha ao salvar.");
		}
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
				<FormField
					control={form.control}
					name="tipo"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Gatilho</FormLabel>
							<Select onValueChange={field.onChange} value={field.value}>
								<FormControl>
									<SelectTrigger className="w-full">
										<SelectValue />
									</SelectTrigger>
								</FormControl>
								<SelectContent>
									<SelectItem value="estagio">Mudança de estágio</SelectItem>
									<SelectItem value="aniversario">
										Aniversário do cliente
									</SelectItem>
								</SelectContent>
							</Select>
							<FormMessage />
						</FormItem>
					)}
				/>

				{tipo === "estagio" && (
					<FormField
						control={form.control}
						name="estagioId"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Estágio</FormLabel>
								<Select onValueChange={field.onChange} value={field.value}>
									<FormControl>
										<SelectTrigger className="w-full">
											<SelectValue placeholder="Selecione" />
										</SelectTrigger>
									</FormControl>
									<SelectContent>
										{estagiosQuery.data?.map((estagio) => (
											<SelectItem key={estagio.id} value={estagio.id}>
												{estagio.nome}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
								<FormMessage />
							</FormItem>
						)}
					/>
				)}

				<FormField
					control={form.control}
					name="templateMensagem"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Mensagem</FormLabel>
							<FormControl>
								<Textarea className="min-h-24" {...field} />
							</FormControl>
							<p className="text-xs text-muted-foreground">
								Placeholders disponíveis:{" "}
								{tipo === "estagio"
									? PLACEHOLDERS_ESTAGIO
									: PLACEHOLDERS_ANIVERSARIO}
							</p>
							<FormMessage />
						</FormItem>
					)}
				/>

				<FormField
					control={form.control}
					name="ativo"
					render={({ field }) => (
						<FormItem className="flex flex-row items-center gap-2">
							<FormControl>
								<Checkbox
									checked={field.value}
									onCheckedChange={field.onChange}
								/>
							</FormControl>
							<FormLabel className="!mt-0">Ativa</FormLabel>
						</FormItem>
					)}
				/>

				<div className="flex justify-end border-t pt-4">
					<Button type="submit" disabled={form.formState.isSubmitting}>
						{submitLabel}
					</Button>
				</div>
			</form>
		</Form>
	);
}
