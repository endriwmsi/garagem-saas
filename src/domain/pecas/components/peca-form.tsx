import { zodResolver } from "@hookform/resolvers/zod";
import { Package } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "#/shared/components/ui/button";
import {
	CurrencyInput,
	formatCentsToBRL,
} from "#/shared/components/ui/currency-input";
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
import { calcularPrecoVenda } from "../lib/preco-venda";
import { type CreatePecaInput, createPecaSchema } from "../schemas/peca";

function SectionHeading({
	icon: Icon,
	title,
	description,
}: {
	icon: React.ComponentType<{ className?: string }>;
	title: string;
	description?: string;
}) {
	return (
		<div className="flex items-center gap-2">
			<div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
				<Icon className="size-3.5" />
			</div>
			<div>
				<h2 className="text-sm font-medium">{title}</h2>
				{description && (
					<p className="text-xs text-muted-foreground">{description}</p>
				)}
			</div>
		</div>
	);
}

export function PecaForm({
	defaultValues,
	onSubmit,
	submitLabel,
}: {
	defaultValues: CreatePecaInput;
	onSubmit: (values: CreatePecaInput) => Promise<void>;
	submitLabel: string;
}) {
	const form = useForm<CreatePecaInput>({
		resolver: zodResolver(createPecaSchema),
		defaultValues,
	});

	const precoCusto = form.watch("precoCustoCentavos");
	const margemTipo = form.watch("margemTipo");
	const margemValor = form.watch("margemValor");
	const precoVenda = calcularPrecoVenda(precoCusto, margemTipo, margemValor);

	async function handleSubmit(values: CreatePecaInput) {
		try {
			await onSubmit(values);
			toast.success("Peça salva.");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao salvar a peça.",
			);
		}
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
				<section className="space-y-3">
					<SectionHeading
						icon={Package}
						title="Dados da peça"
						description="Preço de custo e margem — o preço de venda é sempre calculado."
					/>

					<div className="grid grid-cols-2 gap-3 rounded-lg border p-4">
						<div className="col-span-2">
							<FormField
								control={form.control}
								name="nome"
								render={({ field }) => (
									<FormItem>
										<FormLabel>Nome</FormLabel>
										<FormControl>
											<Input placeholder="ex: Filtro de óleo" {...field} />
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
						</div>

						<FormField
							control={form.control}
							name="codigo"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Código/SKU (opcional)</FormLabel>
									<FormControl>
										<Input {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						<FormField
							control={form.control}
							name="categoria"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Categoria (opcional)</FormLabel>
									<FormControl>
										<Input placeholder="ex: Filtros" {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						<FormField
							control={form.control}
							name="precoCustoCentavos"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Preço de custo</FormLabel>
									<FormControl>
										<CurrencyInput {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						<FormField
							control={form.control}
							name="margemTipo"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Tipo de margem</FormLabel>
									<Select onValueChange={field.onChange} value={field.value}>
										<FormControl>
											<SelectTrigger className="w-full">
												<SelectValue />
											</SelectTrigger>
										</FormControl>
										<SelectContent>
											<SelectItem value="percentual">Percentual</SelectItem>
											<SelectItem value="fixo">Valor fixo</SelectItem>
										</SelectContent>
									</Select>
									<FormMessage />
								</FormItem>
							)}
						/>

						{margemTipo === "percentual" ? (
							<FormField
								control={form.control}
								name="margemValor"
								render={({ field }) => (
									<FormItem>
										<FormLabel>Margem (%)</FormLabel>
										<FormControl>
											<Input
												type="number"
												step="0.01"
												min={0}
												value={field.value / 100}
												onChange={(event) =>
													field.onChange(
														Math.round(Number(event.target.value) * 100),
													)
												}
											/>
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
						) : (
							<FormField
								control={form.control}
								name="margemValor"
								render={({ field }) => (
									<FormItem>
										<FormLabel>Margem (R$)</FormLabel>
										<FormControl>
											<CurrencyInput {...field} />
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
						)}

						<div className="col-span-2 flex items-center justify-between rounded-md border bg-muted/40 px-4 py-3">
							<span className="text-sm text-muted-foreground">
								Preço de venda (calculado)
							</span>
							<span className="text-lg font-semibold">
								{formatCentsToBRL(precoVenda)}
							</span>
						</div>
					</div>
				</section>

				<div className="flex justify-end border-t pt-4">
					<Button type="submit" disabled={form.formState.isSubmitting}>
						{submitLabel}
					</Button>
				</div>
			</form>
		</Form>
	);
}
