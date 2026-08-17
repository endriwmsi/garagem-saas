import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { ORGAOS } from "#/domain/acoes/components/acao-columns";
import { useCreateAcao, useUpdateAcao } from "#/domain/acoes/hooks/use-acoes";
import {
	type CreateAcaoInput,
	createAcaoSchema,
} from "#/domain/acoes/schemas/acao";
import { Button } from "#/shared/components/ui/button";
import { Checkbox } from "#/shared/components/ui/checkbox";
import { CurrencyInput } from "#/shared/components/ui/currency-input";
import { DateTimePicker } from "#/shared/components/ui/date-time-picker";
import {
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "#/shared/components/ui/dialog";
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
import type { AcaoRow } from "../types/acao";

type AcaoFormProps = {
	acao:
		| (AcaoRow & {
				dataInicio: Date | null;
				dataFim: Date | null;
				responsavel: string | null;
				custoProcesso: number | null;
		  })
		| null;
	onDone: () => void;
};

export const AcaoForm = ({ acao, onDone }: AcaoFormProps) => {
	const createAcao = useCreateAcao();
	const updateAcao = useUpdateAcao();

	const form = useForm<CreateAcaoInput>({
		resolver: zodResolver(createAcaoSchema),
		defaultValues: {
			nome: acao?.nome ?? "",
			dataInicio: acao?.dataInicio ? acao.dataInicio.toISOString() : null,
			dataFim: acao?.dataFim ? acao.dataFim.toISOString() : null,
			responsavel: acao?.responsavel ?? "",
			custoProcesso: acao?.custoProcesso ?? null,
			visivel: acao?.visivel ?? true,
			permiteEnvios: acao?.permiteEnvios ?? true,
			statusSpc:
				(acao?.statusSpc as CreateAcaoInput["statusSpc"]) ??
				"aguardando_baixas",
			statusBoaVista:
				(acao?.statusBoaVista as CreateAcaoInput["statusBoaVista"]) ??
				"aguardando_baixas",
			statusSerasa:
				(acao?.statusSerasa as CreateAcaoInput["statusSerasa"]) ??
				"aguardando_baixas",
			statusCenprotNacional:
				(acao?.statusCenprotNacional as CreateAcaoInput["statusCenprotNacional"]) ??
				"aguardando_baixas",
			statusCenprotSp:
				(acao?.statusCenprotSp as CreateAcaoInput["statusCenprotSp"]) ??
				"aguardando_baixas",
		},
	});

	async function onSubmit(values: CreateAcaoInput) {
		try {
			if (acao) {
				await updateAcao.mutateAsync({ ...values, id: acao.id });
			} else {
				await createAcao.mutateAsync(values);
			}
			toast.success("Ação salva.");
			onDone();
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao salvar a ação.",
			);
		}
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
				<DialogHeader>
					<DialogTitle>{acao ? "Editar ação" : "Nova ação"}</DialogTitle>
				</DialogHeader>

				<FormField
					control={form.control}
					name="nome"
					render={({ field }) => (
						<FormItem>
							<FormLabel>Nome</FormLabel>
							<FormControl>
								<Input {...field} />
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<div className="grid grid-cols-1 gap-4">
					<FormField
						control={form.control}
						name="dataInicio"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Início</FormLabel>
								<FormControl>
									<DateTimePicker
										value={field.value ? new Date(field.value) : undefined}
										onChange={(date) =>
											field.onChange(date ? date.toISOString() : null)
										}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
					<FormField
						control={form.control}
						name="dataFim"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Fim</FormLabel>
								<FormControl>
									<DateTimePicker
										value={field.value ? new Date(field.value) : undefined}
										onChange={(date) =>
											field.onChange(date ? date.toISOString() : null)
										}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
				</div>

				<div className="grid grid-cols-2 gap-4">
					<FormField
						control={form.control}
						name="responsavel"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Responsável</FormLabel>
								<FormControl>
									<Input {...field} />
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
					<FormField
						control={form.control}
						name="custoProcesso"
						render={({ field }) => (
							<FormItem>
								<FormLabel>Custo do processo</FormLabel>
								<FormControl>
									<CurrencyInput
										value={field.value}
										onChange={field.onChange}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
				</div>

				<div className="flex gap-6">
					<FormField
						control={form.control}
						name="visivel"
						render={({ field }) => (
							<div className="flex items-center gap-2 text-sm">
								<Checkbox
									id="visivel"
									checked={field.value}
									onCheckedChange={field.onChange}
								/>
								<label htmlFor="visivel">Visível</label>
							</div>
						)}
					/>
					<FormField
						control={form.control}
						name="permiteEnvios"
						render={({ field }) => (
							<div className="flex items-center gap-2 text-sm">
								<Checkbox
									id="permiteEnvios"
									checked={field.value}
									onCheckedChange={field.onChange}
								/>
								<label htmlFor="permiteEnvios">Permite envios</label>
							</div>
						)}
					/>
				</div>

				<div className="space-y-3 rounded-md border p-3">
					<h3 className="text-sm font-medium">Status por órgão</h3>
					<div className="grid grid-cols-2 gap-3">
						{ORGAOS.map((orgao) => (
							<FormField
								key={orgao.key}
								control={form.control}
								name={orgao.key}
								render={({ field }) => (
									<FormItem>
										<FormLabel>{orgao.label}</FormLabel>
										<Select onValueChange={field.onChange} value={field.value}>
											<FormControl>
												<SelectTrigger className="w-full">
													<SelectValue />
												</SelectTrigger>
											</FormControl>
											<SelectContent>
												<SelectItem value="aguardando_baixas">
													Aguardando baixas
												</SelectItem>
												<SelectItem value="baixas_iniciadas">
													Baixas iniciadas
												</SelectItem>
												<SelectItem value="baixas_completas">
													Baixas completas
												</SelectItem>
											</SelectContent>
										</Select>
										<FormMessage />
									</FormItem>
								)}
							/>
						))}
					</div>
				</div>

				<DialogFooter>
					<Button type="submit" disabled={form.formState.isSubmitting}>
						Salvar
					</Button>
				</DialogFooter>
			</form>
		</Form>
	);
};
