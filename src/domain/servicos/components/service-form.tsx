import { zodResolver } from "@hookform/resolvers/zod";
import { FileSliders, Info, Layers, ListChecks } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { useAssociacoes } from "#/domain/associacoes/hooks/use-associacoes";
import { useActivePlans } from "#/domain/planos/hooks/use-planos";
import { Button } from "#/shared/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";
import { Checkbox } from "#/shared/components/ui/checkbox";
import { CurrencyInput } from "#/shared/components/ui/currency-input";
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
import { Textarea } from "#/shared/components/ui/textarea";
import { sanitizeSlugInput } from "#/shared/lib/slug";
import {
	type CreateServiceInput,
	createServiceSchema,
} from "../schemas/service";
import { FieldArrayEditor } from "./field-array-editor";
import { IconPicker } from "./icon-picker";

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
	afterCapabilities,
}: {
	defaultValues: CreateServiceInput;
	onSubmit: (values: CreateServiceInput) => Promise<void>;
	submitLabel: string;
	// Renderizado logo abaixo do card de capacidades (checkboxes) — usado
	// pela tela de edição para encaixar o editor de template de assinatura
	// ali, e não em outro lugar do formulário.
	afterCapabilities?: React.ReactNode;
}) {
	const associacoesQuery = useAssociacoes();
	const activePlansQuery = useActivePlans();

	const form = useForm<CreateServiceInput>({
		resolver: zodResolver(createServiceSchema),
		defaultValues,
	});

	const publicLinkEnabled = form.watch("publicLinkEnabled");
	const availableToAllPlans = form.watch("availableToAllPlans");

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
						description="Como aparece no catálogo, preço e associação vinculada."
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
											<Input placeholder="ex: Limpeza de nome SPC" {...field} />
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
									<FormLabel>Categoria</FormLabel>
									<Select onValueChange={field.onChange} value={field.value}>
										<FormControl>
											<SelectTrigger className="w-full">
												<SelectValue />
											</SelectTrigger>
										</FormControl>
										<SelectContent>
											<SelectItem value="servicos">Serviços</SelectItem>
											<SelectItem value="consultas">Consultas</SelectItem>
										</SelectContent>
									</Select>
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
							name="associacaoId"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Associação</FormLabel>
									<Select
										onValueChange={(value) =>
											field.onChange(value === "none" ? null : value)
										}
										value={field.value ?? "none"}
									>
										<FormControl>
											<SelectTrigger className="w-full">
												<SelectValue />
											</SelectTrigger>
										</FormControl>
										<SelectContent>
											<SelectItem value="none">Nenhuma</SelectItem>
											{associacoesQuery.data?.map((associacao) => (
												<SelectItem key={associacao.id} value={associacao.id}>
													{associacao.nome}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
									<FormMessage />
								</FormItem>
							)}
						/>

						<FormField
							control={form.control}
							name="icon"
							render={({ field }) => (
								<FormItem>
									<FormLabel>Ícone</FormLabel>
									<FormControl>
										<IconPicker value={field.value} onChange={field.onChange} />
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

						<div className="col-span-4">
							<FormField
								control={form.control}
								name="warningMessage"
								render={({ field }) => (
									<FormItem>
										<FormLabel>Aviso ao solicitar (opcional)</FormLabel>
										<FormControl>
											<Textarea
												className="min-h-14"
												placeholder="Exibido pro member em 'Novo envio', antes de adicionar clientes."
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

				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2 text-base">
							<ListChecks className="size-4 text-primary" />
							Capacidades
						</CardTitle>
						<CardDescription>
							Comportamentos que este serviço habilita no fluxo de solicitação.
						</CardDescription>
					</CardHeader>
					<CardContent className="grid grid-cols-3 gap-3">
						<FormField
							control={form.control}
							name="requiresDocument"
							render={({ field }) => (
								<label
									htmlFor="requiresDocument"
									className="flex cursor-pointer items-center gap-2 rounded-md border p-3 text-sm has-[button[data-state=checked]]:border-primary/50 has-[button[data-state=checked]]:bg-primary/5"
								>
									<Checkbox
										id="requiresDocument"
										checked={field.value}
										onCheckedChange={field.onChange}
									/>
									Exige documento
								</label>
							)}
						/>
						<FormField
							control={form.control}
							name="allowsSuccessPayment"
							render={({ field }) => (
								<label
									htmlFor="allowsSuccessPayment"
									className="flex cursor-pointer items-center gap-2 rounded-md border p-3 text-sm has-[button[data-state=checked]]:border-primary/50 has-[button[data-state=checked]]:bg-primary/5"
								>
									<Checkbox
										id="allowsSuccessPayment"
										checked={field.value}
										onCheckedChange={field.onChange}
									/>
									Permite pagamento no êxito
								</label>
							)}
						/>
						<FormField
							control={form.control}
							name="publicLinkEnabled"
							render={({ field }) => (
								<label
									htmlFor="publicLinkEnabled"
									className="flex cursor-pointer items-center gap-2 rounded-md border p-3 text-sm has-[button[data-state=checked]]:border-primary/50 has-[button[data-state=checked]]:bg-primary/5"
								>
									<Checkbox
										id="publicLinkEnabled"
										checked={field.value}
										onCheckedChange={(checked) => {
											field.onChange(checked);
											if (!checked) form.setValue("requiresSignature", false);
										}}
									/>
									Link público de preenchimento
								</label>
							)}
						/>
						<FormField
							control={form.control}
							name="requiresSignature"
							render={({ field }) => (
								<div className="space-y-1">
									<label
										htmlFor="requiresSignature"
										className={
											"flex cursor-pointer items-center gap-2 rounded-md border p-3 text-sm has-[button[data-state=checked]]:border-primary/50 has-[button[data-state=checked]]:bg-primary/5" +
											(publicLinkEnabled ? "" : " opacity-50")
										}
									>
										<Checkbox
											id="requiresSignature"
											checked={field.value}
											disabled={!publicLinkEnabled}
											onCheckedChange={field.onChange}
										/>
										Exige assinatura digital
									</label>
									{!publicLinkEnabled && (
										<p className="px-1 text-xs text-muted-foreground">
											Requer a opção de "Link público de preenchimento".
										</p>
									)}
								</div>
							)}
						/>
						<FormField
							control={form.control}
							name="requiresAcao"
							render={({ field }) => (
								<label
									htmlFor="requiresAcao"
									className="flex cursor-pointer items-center gap-2 rounded-md border p-3 text-sm has-[button[data-state=checked]]:border-primary/50 has-[button[data-state=checked]]:bg-primary/5"
								>
									<Checkbox
										id="requiresAcao"
										checked={field.value}
										onCheckedChange={field.onChange}
									/>
									Requer ação
								</label>
							)}
						/>
						<FormField
							control={form.control}
							name="allowsPlanilhaUpload"
							render={({ field }) => (
								<label
									htmlFor="allowsPlanilhaUpload"
									className="flex cursor-pointer items-center gap-2 rounded-md border p-3 text-sm has-[button[data-state=checked]]:border-primary/50 has-[button[data-state=checked]]:bg-primary/5"
								>
									<Checkbox
										id="allowsPlanilhaUpload"
										checked={field.value}
										onCheckedChange={field.onChange}
									/>
									Permite upload de planilha
								</label>
							)}
						/>
					</CardContent>
				</Card>

				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2 text-base">
							<Layers className="size-4 text-primary" />
							Disponibilidade por plano
						</CardTitle>
						<CardDescription>
							Quais members podem solicitar e revender este serviço.
						</CardDescription>
					</CardHeader>
					<CardContent className="space-y-4">
						<FormField
							control={form.control}
							name="availableToAllPlans"
							render={({ field }) => (
								<label
									htmlFor="availableToAllPlans"
									className="flex cursor-pointer items-center gap-2 rounded-md border p-3 text-sm has-[button[data-state=checked]]:border-primary/50 has-[button[data-state=checked]]:bg-primary/5"
								>
									<Checkbox
										id="availableToAllPlans"
										checked={field.value}
										onCheckedChange={(checked) => {
											field.onChange(checked);
											if (checked) form.setValue("planIds", []);
										}}
									/>
									Disponível para todos os planos
								</label>
							)}
						/>

						{!availableToAllPlans && (
							<FormField
								control={form.control}
								name="planIds"
								render={({ field }) => (
									<FormItem>
										<FormLabel>Planos com acesso</FormLabel>
										{activePlansQuery.data?.length === 0 ? (
											<p className="text-xs text-muted-foreground">
												Nenhum plano ativo cadastrado ainda.
											</p>
										) : (
											<div className="grid grid-cols-3 gap-2 rounded-md border p-3">
												{activePlansQuery.data?.map((plan) => {
													const checked = field.value.includes(plan.id);
													return (
														<label
															key={plan.id}
															htmlFor={`plan-${plan.id}`}
															className="flex cursor-pointer items-center gap-2 text-sm"
														>
															<Checkbox
																id={`plan-${plan.id}`}
																checked={checked}
																onCheckedChange={(next) =>
																	field.onChange(
																		next
																			? [...field.value, plan.id]
																			: field.value.filter(
																					(id) => id !== plan.id,
																				),
																	)
																}
															/>
															{plan.name}
														</label>
													);
												})}
											</div>
										)}
										<FormMessage />
									</FormItem>
								)}
							/>
						)}
					</CardContent>
				</Card>

				{afterCapabilities}

				<section className="space-y-3">
					<SectionHeading
						icon={FileSliders}
						title="Campos do formulário"
						description="O que o member preenche por cliente. Campos de 'linha inteira' ficam sozinhos na tela; os de 'meia linha' ficam lado a lado, em pares."
					/>
					<FieldArrayEditor control={form.control} />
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
