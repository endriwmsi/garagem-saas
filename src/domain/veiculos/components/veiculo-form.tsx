import { zodResolver } from "@hookform/resolvers/zod";
import { Car } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useClientes } from "#/domain/clientes/hooks/use-clientes";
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
import {
	type CreateVeiculoInput,
	createVeiculoSchema,
} from "../schemas/veiculo";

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

export function VeiculoForm({
	defaultValues,
	onSubmit,
	submitLabel,
	lockCliente,
}: {
	defaultValues: CreateVeiculoInput;
	onSubmit: (values: CreateVeiculoInput) => Promise<void>;
	submitLabel: string;
	// Trava a seleção de cliente quando o veículo já nasce vinculado (ex.:
	// criado a partir da ficha do cliente) — evita reparentar sem querer.
	lockCliente?: boolean;
}) {
	const clientesQuery = useClientes({ search: "" });

	const form = useForm<CreateVeiculoInput>({
		resolver: zodResolver(createVeiculoSchema),
		defaultValues,
	});

	async function handleSubmit(values: CreateVeiculoInput) {
		try {
			await onSubmit(values);
			toast.success("Veículo salvo.");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao salvar o veículo.",
			);
		}
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
				<section className="space-y-3">
					<SectionHeading icon={Car} title="Dados do veículo" />

					<div className="grid grid-cols-2 gap-3 rounded-lg border p-4">
						<div className="col-span-2">
							<FormField
								control={form.control}
								name="clienteId"
								render={({ field }) => (
									<FormItem>
										<FormLabel>Cliente</FormLabel>
										<Select
											onValueChange={field.onChange}
											value={field.value}
											disabled={lockCliente}
										>
											<FormControl>
												<SelectTrigger className="w-full">
													<SelectValue placeholder="Selecione o cliente" />
												</SelectTrigger>
											</FormControl>
											<SelectContent>
												{clientesQuery.data?.map((cliente) => (
													<SelectItem key={cliente.id} value={cliente.id}>
														{cliente.nome}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
										<FormMessage />
									</FormItem>
								)}
							/>
						</div>

						<FormField
							control={form.control}
							name="placa"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Placa</FormLabel>
									<FormControl>
										<Input
											placeholder="ex: ABC1D23"
											{...field}
											onChange={(event) =>
												field.onChange(event.target.value.toUpperCase())
											}
										/>
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						<FormField
							control={form.control}
							name="modelo"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Modelo</FormLabel>
									<FormControl>
										<Input placeholder="ex: Onix" {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						<FormField
							control={form.control}
							name="marca"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Marca (opcional)</FormLabel>
									<FormControl>
										<Input placeholder="ex: Chevrolet" {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						<FormField
							control={form.control}
							name="ano"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Ano (opcional)</FormLabel>
									<FormControl>
										<Input
											type="number"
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

						<FormField
							control={form.control}
							name="km"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Km atual (opcional)</FormLabel>
									<FormControl>
										<Input
											type="number"
											min={0}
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
