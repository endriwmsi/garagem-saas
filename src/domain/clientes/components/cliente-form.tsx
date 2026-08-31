import { zodResolver } from "@hookform/resolvers/zod";
import { IdCard, User } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "#/shared/components/ui/button";
import { DatePicker } from "#/shared/components/ui/date-picker";
import { DocumentInput } from "#/shared/components/ui/document-input";
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "#/shared/components/ui/form";
import { Input } from "#/shared/components/ui/input";
import { PhoneInput } from "#/shared/components/ui/phone-input";
import {
	type CreateClienteInput,
	createClienteSchema,
} from "../schemas/cliente";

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

export function ClienteForm({
	defaultValues,
	onSubmit,
	submitLabel,
}: {
	defaultValues: CreateClienteInput;
	onSubmit: (values: CreateClienteInput) => Promise<void>;
	submitLabel: string;
}) {
	const form = useForm<CreateClienteInput>({
		resolver: zodResolver(createClienteSchema),
		defaultValues,
	});

	async function handleSubmit(values: CreateClienteInput) {
		try {
			await onSubmit(values);
			toast.success("Cliente salvo.");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao salvar o cliente.",
			);
		}
	}

	return (
		<Form {...form}>
			<form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
				<section className="space-y-3">
					<SectionHeading
						icon={User}
						title="Dados do cliente"
						description="Nome, contato e data de nascimento (usada na automação de aniversário)."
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
											<Input placeholder="ex: João da Silva" {...field} />
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
						</div>

						<FormField
							control={form.control}
							name="email"
							render={({ field }) => (
								<FormItem>
									<FormLabel>E-mail (opcional)</FormLabel>
									<FormControl>
										<Input
											type="email"
											placeholder="ex: joao@exemplo.com"
											{...field}
										/>
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						<FormField
							control={form.control}
							name="telefone"
							render={({ field }) => (
								<FormItem>
									<FormLabel>WhatsApp (opcional)</FormLabel>
									<FormControl>
										<PhoneInput {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						<FormField
							control={form.control}
							name="documento"
							render={({ field }) => (
								<FormItem>
									<FormLabel>CPF/CNPJ (opcional)</FormLabel>
									<FormControl>
										<DocumentInput documentType="auto" {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>

						<FormField
							control={form.control}
							name="dataNascimento"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Data de nascimento (opcional)</FormLabel>
									<FormControl>
										<DatePicker
											value={field.value ? new Date(field.value) : null}
											onChange={(date) =>
												field.onChange(
													date ? date.toISOString().slice(0, 10) : "",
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

				<section className="space-y-3">
					<SectionHeading icon={IdCard} title="Endereço (opcional)" />

					<div className="grid grid-cols-4 gap-3 rounded-lg border p-4">
						<div className="col-span-3">
							<FormField
								control={form.control}
								name="street"
								render={({ field }) => (
									<FormItem>
										<FormLabel>Logradouro</FormLabel>
										<FormControl>
											<Input {...field} />
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
						</div>
						<FormField
							control={form.control}
							name="number"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Número</FormLabel>
									<FormControl>
										<Input {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
						<div className="col-span-2">
							<FormField
								control={form.control}
								name="complement"
								render={({ field }) => (
									<FormItem>
										<FormLabel>Complemento</FormLabel>
										<FormControl>
											<Input {...field} />
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
						</div>
						<div className="col-span-2">
							<FormField
								control={form.control}
								name="neighborhood"
								render={({ field }) => (
									<FormItem>
										<FormLabel>Bairro</FormLabel>
										<FormControl>
											<Input {...field} />
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
						</div>
						<div className="col-span-2">
							<FormField
								control={form.control}
								name="city"
								render={({ field }) => (
									<FormItem>
										<FormLabel>Cidade</FormLabel>
										<FormControl>
											<Input {...field} />
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>
						</div>
						<FormField
							control={form.control}
							name="uf"
							render={({ field }) => (
								<FormItem>
									<FormLabel>UF</FormLabel>
									<FormControl>
										<Input maxLength={2} {...field} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
						<FormField
							control={form.control}
							name="cep"
							render={({ field }) => (
								<FormItem>
									<FormLabel>CEP</FormLabel>
									<FormControl>
										<Input {...field} />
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
