import { zodResolver } from "@hookform/resolvers/zod";
import { Info, RefreshCw } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "#/shared/components/ui/button";
import { CurrencyInput } from "#/shared/components/ui/currency-input";
import {
	Form,
	FormControl,
	FormDescription,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "#/shared/components/ui/form";
import { Input } from "#/shared/components/ui/input";
import { Switch } from "#/shared/components/ui/switch";
import { Textarea } from "#/shared/components/ui/textarea";
import { sanitizeSlugInput } from "#/shared/lib/slug";
import {
	type CreateServiceInput,
	createServiceSchema,
} from "../schemas/service";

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

export function ServiceForm({
	defaultValues,
	onSubmit,
	submitLabel,
}: {
	defaultValues: CreateServiceInput;
	onSubmit: (values: CreateServiceInput) => Promise<void>;
	submitLabel: string;
}) {
	const form = useForm<CreateServiceInput>({
		resolver: zodResolver(createServiceSchema),
		defaultValues,
	});
	const isRecorrente = form.watch("isRecorrente");

	async function handleSubmit(values: CreateServiceInput) {
		try {
			await onSubmit(values);
			toast.success("Serviço salvo.");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao salvar o serviço.",
			);
		}
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
				<section className="space-y-3">
					<SectionHeading
						icon={Info}
						title="Detalhes do serviço"
						description="Como aparece no catálogo, preço e tempo estimado."
					/>

					<div className="grid grid-cols-4 gap-3 rounded-lg border p-4">
						<div className="col-span-2">
							<FormField
								control={form.control}
								name="title"
								render={({ field }) => (
									<FormItem>
										<FormLabel>Título</FormLabel>
										<FormControl>
											<Input placeholder="ex: Troca de óleo" {...field} />
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
						</div>
						<div className="col-span-2">
							<FormField
								control={form.control}
								name="slug"
								render={({ field }) => (
									<FormItem>
										<FormLabel>Slug (opcional)</FormLabel>
										<FormControl>
											<Input
												placeholder="gerado automaticamente a partir do título"
												{...field}
												onChange={(event) =>
													field.onChange(sanitizeSlugInput(event.target.value))
												}
											/>
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
						</div>

						<FormField
							control={form.control}
							name="category"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Categoria (opcional)</FormLabel>
									<FormControl>
										<Input placeholder="ex: Revisão, Elétrica" {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						<FormField
							control={form.control}
							name="basePriceInCents"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Preço base</FormLabel>
									<FormControl>
										<CurrencyInput {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						<FormField
							control={form.control}
							name="estimatedMinutes"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Tempo estimado (minutos)</FormLabel>
									<FormControl>
										<Input
											type="number"
											min={0}
											placeholder="ex: 60"
											value={field.value ?? ""}
											onChange={(event) =>
												field.onChange(
													event.target.value === ""
														? undefined
														: Number(event.target.value),
												)
											}
										/>
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						<div className="col-span-4">
							<FormField
								control={form.control}
								name="description"
								render={({ field }) => (
									<FormItem>
										<FormLabel>Descrição</FormLabel>
										<FormControl>
											<Textarea
												className="min-h-14"
												placeholder="Explique em poucas frases o que esse serviço faz."
												{...field}
											/>
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
						</div>
					</div>
				</section>

				<section className="space-y-3">
					<SectionHeading
						icon={RefreshCw}
						title="Recorrência"
						description="Se o serviço é feito periodicamente (ex: troca de óleo), o mecânico responsável recebe um alerta quando o veículo estiver vencido."
					/>

					<div className="grid grid-cols-4 gap-3 rounded-lg border p-4">
						<div className="col-span-4 flex items-center justify-between">
							<FormField
								control={form.control}
								name="isRecorrente"
								render={({ field }) => (
									<FormItem className="flex flex-1 items-center justify-between">
										<div>
											<FormLabel>Serviço recorrente</FormLabel>
											<FormDescription>
												Ativa o alerta de manutenção por veículo.
											</FormDescription>
										</div>
										<FormControl>
											<Switch
												checked={field.value}
												onCheckedChange={field.onChange}
											/>
										</FormControl>
									</FormItem>
								)}
							/>
						</div>

						<div className="col-span-2">
							<FormField
								control={form.control}
								name="intervaloDiasRecomendado"
								render={({ field }) => (
									<FormItem>
										<FormLabel>Intervalo recomendado (dias)</FormLabel>
										<FormControl>
											<Input
												type="number"
												min={1}
												disabled={!isRecorrente}
												placeholder="ex: 90"
												value={field.value ?? ""}
												onChange={(event) =>
													field.onChange(
														event.target.value === ""
															? undefined
															: Number(event.target.value),
													)
												}
											/>
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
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
