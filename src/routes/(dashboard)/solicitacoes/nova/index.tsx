import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import {
	AlertTriangle,
	Download,
	FileSignature,
	FileSpreadsheet,
	Megaphone,
	Package,
	Paperclip,
	Receipt,
	Send,
	Tag,
	Trash2,
	UserPlus,
	Users,
	X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { useAcoesForEnvio } from "#/domain/acoes/hooks/use-acoes";
import { useMyPrices } from "#/domain/precos/hooks/use-precos";
import {
	useActiveServices,
	useServiceForRequest,
} from "#/domain/servicos/hooks/use-services";
import { parsePlanilhaFile } from "#/domain/solicitacoes/components/planilha-upload";
import {
	useCreateEnvio,
	useUploadCustomerDocument,
} from "#/domain/solicitacoes/hooks/use-envios";
import type { EnvioCustomerInput } from "#/domain/solicitacoes/schemas/envio";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { TypedFieldInput } from "#/shared/components/typed-field-input";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "#/shared/components/ui/dialog";
import { Input } from "#/shared/components/ui/input";
import { Label } from "#/shared/components/ui/label";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "#/shared/components/ui/popover";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "#/shared/components/ui/select";
import { Separator } from "#/shared/components/ui/separator";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "#/shared/components/ui/table";
import {
	Tabs,
	TabsContent,
	TabsList,
	TabsTrigger,
} from "#/shared/components/ui/tabs";
import { formatCurrency } from "#/shared/lib/utils";

export const Route = createFileRoute("/(dashboard)/solicitacoes/nova/")({
	validateSearch: z.object({ serviceId: z.string().catch("") }),
	beforeLoad: ({ context }) => {
		if (context.user.accountType !== "member") {
			throw redirect({ to: "/dashboard" });
		}
	},
	head: () => ({
		meta: [
			{ title: "Novo envio — Abyo" },
			{
				name: "description",
				content: "Solicite um serviço para um ou mais clientes.",
			},
		],
	}),
	component: NovoEnvioPage,
});

const MAX_DOCUMENT_FILES = 10;

type LocalCustomer = EnvioCustomerInput & {
	_key: string;
	documentFiles: File[];
};

type ServiceRequestField = {
	id: string;
	type: "text" | "currency" | "phone" | "cpf" | "cnpj";
	label: string;
	placeholder: string | null;
	required: boolean;
	width: "full" | "half";
};

function StepHeading({
	step,
	icon: Icon,
	title,
	description,
	action,
}: {
	step: number;
	icon: React.ComponentType<{ className?: string }>;
	title: string;
	description?: string;
	action?: React.ReactNode;
}) {
	return (
		<div className="flex items-start justify-between gap-3">
			<div className="flex items-start gap-3">
				<div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
					{step}
				</div>
				<div className="space-y-0.5">
					<CardTitle className="flex items-center gap-2 text-base">
						<Icon className="size-4 text-primary" />
						{title}
					</CardTitle>
					{description && <CardDescription>{description}</CardDescription>}
				</div>
			</div>
			{action}
		</div>
	);
}

function NovoEnvioPage() {
	const navigate = useNavigate();
	const search = Route.useSearch();
	const servicesQuery = useActiveServices();
	const [serviceId, setServiceId] = useState(search.serviceId);
	const serviceQuery = useServiceForRequest(serviceId || undefined);
	const pricesQuery = useMyPrices();
	const acoesQuery = useAcoesForEnvio();
	const [acaoId, setAcaoId] = useState("none");
	const [customers, setCustomers] = useState<LocalCustomer[]>([]);
	const [couponCode, setCouponCode] = useState("");
	const [paymentMode, setPaymentMode] = useState<"upfront" | "on_success">(
		"upfront",
	);
	const createEnvio = useCreateEnvio();
	const uploadCustomerDocument = useUploadCustomerDocument();

	const [manualFieldValues, setManualFieldValues] = useState<
		Record<string, string>
	>({});
	const [documentNoticeOpen, setDocumentNoticeOpen] = useState(false);
	const [acknowledgedServiceId, setAcknowledgedServiceId] = useState<
		string | null
	>(null);
	const [downloadingDocument, setDownloadingDocument] = useState(false);
	const [formErrors, setFormErrors] = useState<{
		customers?: boolean;
		acao?: boolean;
		documents?: boolean;
	}>({});
	const customersCardRef = useRef<HTMLDivElement>(null);
	const acaoFieldRef = useRef<HTMLDivElement>(null);
	const documentsWarningRef = useRef<HTMLParagraphElement>(null);

	const service = serviceQuery.data?.service;
	const fields = serviceQuery.data?.fields ?? [];

	// Reaparece toda vez que um serviço com documento para assinar e/ou aviso
	// configurado é selecionado ou solicitado de novo — comparado contra o
	// último serviço já reconhecido via "Eu entendi", não um booleano solto.
	useEffect(() => {
		if (
			(service?.documentTemplateUrl || service?.warningMessage) &&
			service.id === serviceId &&
			acknowledgedServiceId !== serviceId
		) {
			setDocumentNoticeOpen(true);
		}
	}, [service, serviceId, acknowledgedServiceId]);

	function acknowledgeDocumentNotice() {
		if (service) setAcknowledgedServiceId(service.id);
		setDocumentNoticeOpen(false);
	}

	// `download` no <a> é ignorado pelo browser em link cross-origin (o PDF
	// vive no bucket S3, origem diferente da app) — só força o download
	// buscando o arquivo como blob e disparando o clique num link local.
	async function downloadDocumentTemplate(url: string) {
		setDownloadingDocument(true);
		try {
			const response = await fetch(url);
			if (!response.ok) throw new Error("Falha ao baixar o documento.");
			const blob = await response.blob();
			const blobUrl = URL.createObjectURL(blob);
			const link = document.createElement("a");
			link.href = blobUrl;
			link.download = "documento-para-assinatura.pdf";
			document.body.appendChild(link);
			link.click();
			link.remove();
			URL.revokeObjectURL(blobUrl);
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao baixar o documento.",
			);
		} finally {
			setDownloadingDocument(false);
		}
	}

	const documentNoticePending = Boolean(
		(service?.documentTemplateUrl || service?.warningMessage) &&
			acknowledgedServiceId !== serviceId,
	);
	// "Exige documento" (genérico — carteira de identidade, etc.) e o
	// documento com template para assinar são gatilhos independentes, mas os
	// dois pedem o mesmo anexo por cliente na hora da solicitação.
	const documentUploadRequired = Boolean(
		service?.requiresDocument || service?.documentTemplateUrl,
	);
	const missingDocumentCount = documentUploadRequired
		? customers.filter((customer) => customer.documentFiles.length === 0).length
		: 0;
	// Preço que este member paga (não o basePriceInCents do catálogo) — o
	// custo específico que quem o indicou configurou pra ele (`/minha-rede`
	// de quem o indicou), não mais um valor uniforme.
	const unitPriceInCents =
		pricesQuery.data?.find((price) => price.serviceId === serviceId)
			?.costPriceInCents ??
		service?.basePriceInCents ??
		0;
	const subtotal = service ? unitPriceInCents * customers.length : 0;

	// Serviço sem nenhum campo configurado não tem o que o cliente preencha —
	// nada de campo fixo de "nome"/"documento" mais, os campos são os que o
	// admin definiu livremente para este serviço (seção 5.4).
	const serviceHasNoFields = Boolean(service) && fields.length === 0;

	function addManualCustomer() {
		const missing = fields.filter(
			(field) => field.required && !manualFieldValues[field.id]?.trim(),
		);
		if (missing.length > 0) {
			toast.error(
				`Preencha os campos obrigatórios: ${missing.map((field) => field.label).join(", ")}.`,
			);
			return;
		}

		setCustomers((prev) => [
			...prev,
			{
				_key: crypto.randomUUID(),
				fieldValues: manualFieldValues,
				documentFiles: [],
			},
		]);
		setManualFieldValues({});
	}

	async function handlePlanilhaUpload(file: File) {
		try {
			const rows = await parsePlanilhaFile(file);
			const parsed: LocalCustomer[] = rows.map((row) => {
				const fieldValues: Record<string, string> = {};
				for (const field of fields) {
					if (row[field.name] !== undefined) {
						fieldValues[field.id] = String(row[field.name]);
					}
				}
				return { _key: crypto.randomUUID(), fieldValues, documentFiles: [] };
			});
			setCustomers((prev) => [...prev, ...parsed]);
			toast.success(`${parsed.length} clientes importados da planilha.`);
		} catch (error) {
			toast.error(
				error instanceof Error
					? error.message
					: "Falha ao importar a planilha.",
			);
		}
	}

	useEffect(() => {
		if (customers.length > 0 && formErrors.customers) {
			setFormErrors((prev) => ({ ...prev, customers: false }));
		}
		if (missingDocumentCount === 0 && formErrors.documents) {
			setFormErrors((prev) => ({ ...prev, documents: false }));
		}
	}, [customers.length, missingDocumentCount, formErrors]);

	function scrollToField(ref: React.RefObject<HTMLElement | null>) {
		ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
	}

	async function handleSubmit() {
		if (!serviceId) return;

		const errors: typeof formErrors = {};
		if (customers.length === 0) errors.customers = true;
		if (service?.requiresAcao && acaoId === "none") errors.acao = true;
		if (missingDocumentCount > 0) errors.documents = true;

		if (Object.keys(errors).length > 0) {
			setFormErrors(errors);
			if (errors.acao) {
				toast.error("Selecione uma ação para solicitar este serviço.");
				scrollToField(acaoFieldRef);
			} else if (errors.documents) {
				toast.error(
					"Anexe o documento de todos os clientes antes de continuar.",
				);
				scrollToField(documentsWarningRef);
			} else if (errors.customers) {
				toast.error("Adicione pelo menos um cliente antes de continuar.");
				scrollToField(customersCardRef);
			}
			return;
		}
		setFormErrors({});

		try {
			const request = await createEnvio.mutateAsync({
				serviceId,
				acaoId: acaoId === "none" ? null : acaoId,
				customers: customers.map(
					({ _key, documentFiles, ...customer }) => customer,
				),
				couponCode: couponCode || undefined,
				paymentMode,
			});

			// Cliente só existe no banco depois da criação — os arquivos ficam
			// em memória até aqui e são vinculados pelo mesmo índice em que
			// foram enviados (create-envio.ts insere na mesma ordem recebida).
			const uploads = customers.flatMap((customer, index) => {
				const customerId = request.customers[index]?.id;
				if (!customerId) return [];
				return customer.documentFiles.map((file) => ({ file, customerId }));
			});

			if (uploads.length > 0) {
				const results = await Promise.allSettled(
					uploads.map((entry) =>
						uploadCustomerDocument.mutateAsync({
							serviceRequestId: request.id,
							customerId: entry.customerId,
							file: entry.file,
						}),
					),
				);
				const failedCount = results.filter(
					(result) => result.status === "rejected",
				).length;
				if (failedCount > 0) {
					toast.error(
						`${failedCount} documento(s) não foram enviados. Anexe novamente na tela do envio.`,
					);
				}
			}

			toast.success("Envio criado.");
			await navigate({
				to: "/solicitacoes/$solicitacaoId",
				params: { solicitacaoId: request.id },
			});
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao criar o envio.",
			);
		}
	}

	return (
		<PageContainer className="max-w-4xl">
			<PageHeader
				title="Novo envio"
				description="Escolha o serviço, adicione os clientes e finalize o pagamento — em três passos."
			/>

			<Card>
				<CardHeader>
					<StepHeading
						step={1}
						icon={Package}
						title="Escolha o serviço"
						description="Selecione o que você quer solicitar para os seus clientes."
					/>
				</CardHeader>
				<CardContent>
					<div className="max-w-sm space-y-2">
						<Label htmlFor="service-select">Serviço</Label>
						<Select
							value={serviceId}
							onValueChange={(value) => {
								setServiceId(value);
								setCustomers([]);
								setManualFieldValues({});
							}}
						>
							<SelectTrigger id="service-select" className="w-full">
								<SelectValue placeholder="Selecione um serviço" />
							</SelectTrigger>
							<SelectContent>
								{servicesQuery.data
									?.filter((item) => item.allowedForMyPlan)
									.map((item) => (
										<SelectItem key={item.id} value={item.id}>
											{item.title}
										</SelectItem>
									))}
							</SelectContent>
						</Select>
					</div>

					{!serviceId && (
						<p className="mt-4 rounded-md border border-dashed p-4 text-sm text-muted-foreground">
							Selecione um serviço acima para continuar — os próximos passos
							aparecem assim que você escolher.
						</p>
					)}

					{service && serviceHasNoFields && (
						<div className="mt-4 flex items-start gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
							<AlertTriangle className="mt-0.5 size-4 shrink-0" />
							<p>
								Este serviço ainda não pode receber solicitações: nenhum campo
								foi configurado. Peça para um administrador configurar os campos
								do serviço.
							</p>
						</div>
					)}
				</CardContent>
			</Card>

			{service && !serviceHasNoFields && !documentNoticePending && (
				<>
					<div ref={customersCardRef}>
						<Card>
							<CardHeader>
								<StepHeading
									step={2}
									icon={Users}
									title="Adicione os clientes"
									description="Um por um, ou importe todos de uma vez pela planilha."
									action={
										customers.length > 0 && (
											<Badge variant="secondary">
												{customers.length} cliente(s)
											</Badge>
										)
									}
								/>
							</CardHeader>
							<CardContent className="space-y-6">
								{service.allowsPlanilhaUpload ? (
									<Tabs defaultValue="manual">
										<TabsList>
											<TabsTrigger value="manual">
												<UserPlus className="size-4" />
												Manual
											</TabsTrigger>
											<TabsTrigger value="planilha">
												<FileSpreadsheet className="size-4" />
												Planilha
											</TabsTrigger>
										</TabsList>
										<TabsContent value="manual" className="pt-3">
											<ManualCustomerForm
												fields={fields}
												values={manualFieldValues}
												onChange={setManualFieldValues}
												onAdd={addManualCustomer}
											/>
										</TabsContent>
										<TabsContent value="planilha" className="pt-3">
											<PlanilhaUploadPanel
												fieldNames={fields.map((field) => field.name)}
												onUpload={handlePlanilhaUpload}
											/>
										</TabsContent>
									</Tabs>
								) : (
									<ManualCustomerForm
										fields={fields}
										values={manualFieldValues}
										onChange={setManualFieldValues}
										onAdd={addManualCustomer}
									/>
								)}

								{documentUploadRequired && customers.length > 0 && (
									<p
										ref={documentsWarningRef}
										className={
											formErrors.documents && missingDocumentCount > 0
												? "font-medium text-destructive text-sm"
												: "text-sm text-muted-foreground"
										}
									>
										Este serviço exige um documento anexado por cliente
										{missingDocumentCount > 0 &&
											` — falta anexar ${missingDocumentCount} de ${customers.length}.`}
									</p>
								)}

								{formErrors.customers && customers.length === 0 && (
									<p className="text-sm text-destructive">
										Adicione pelo menos um cliente à lista antes de continuar.
									</p>
								)}

								{customers.length > 0 && (
									<div className="overflow-hidden rounded-md border">
										<Table>
											<TableHeader>
												<TableRow>
													{fields.map((field) => (
														<TableHead key={field.id}>{field.label}</TableHead>
													))}
													{documentUploadRequired && (
														<TableHead>Anexo</TableHead>
													)}
													<TableHead className="w-10" />
												</TableRow>
											</TableHeader>
											<TableBody>
												{customers.map((customer) => (
													<TableRow key={customer._key}>
														{fields.map((field) => (
															<TableCell key={field.id}>
																{customer.fieldValues[field.id] || "—"}
															</TableCell>
														))}
														{documentUploadRequired && (
															<TableCell>
																<CustomerDocumentCell
																	files={customer.documentFiles}
																	onChange={(files) =>
																		setCustomers((prev) =>
																			prev.map((c) =>
																				c._key === customer._key
																					? { ...c, documentFiles: files }
																					: c,
																			),
																		)
																	}
																/>
															</TableCell>
														)}
														<TableCell className="text-right">
															<Button
																type="button"
																variant="ghost"
																size="icon"
																className="text-muted-foreground hover:text-destructive"
																aria-label="Remover cliente"
																onClick={() =>
																	setCustomers((prev) =>
																		prev.filter(
																			(c) => c._key !== customer._key,
																		),
																	)
																}
															>
																<Trash2 className="size-4" />
															</Button>
														</TableCell>
													</TableRow>
												))}
											</TableBody>
										</Table>
									</div>
								)}
							</CardContent>
						</Card>
					</div>

					<Card>
						<CardHeader>
							<StepHeading
								step={3}
								icon={Receipt}
								title="Revisão e pagamento"
								description="Confira o valor e finalize o envio."
							/>
						</CardHeader>
						<CardContent className="space-y-5">
							<div className="grid gap-4 sm:grid-cols-3">
								{service.requiresAcao && (
									<div className="space-y-1.5" ref={acaoFieldRef}>
										<Label htmlFor="acao-select">
											<Megaphone className="size-3.5" />
											Ação
											<span className="text-destructive"> *</span>
										</Label>
										<Select
											value={acaoId}
											onValueChange={(value) => {
												setAcaoId(value);
												setFormErrors((prev) => ({ ...prev, acao: false }));
											}}
										>
											<SelectTrigger
												id="acao-select"
												aria-invalid={formErrors.acao}
												className="w-full"
											>
												<SelectValue placeholder="Selecione uma ação" />
											</SelectTrigger>
											<SelectContent>
												{acoesQuery.data?.map((item) => (
													<SelectItem key={item.id} value={item.id}>
														{item.nome}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
										{formErrors.acao && (
											<p className="text-sm text-destructive">
												Selecione uma ação para continuar.
											</p>
										)}
									</div>
								)}
								<div className="space-y-1.5">
									<Label htmlFor="coupon-code">
										<Tag className="size-3.5" />
										Cupom (opcional)
									</Label>
									<Input
										id="coupon-code"
										placeholder="ex: PROMO10"
										value={couponCode}
										onChange={(event) => setCouponCode(event.target.value)}
									/>
								</div>
								<div className="space-y-1.5">
									<Label htmlFor="payment-mode">Forma de pagamento</Label>
									<Select
										value={paymentMode}
										onValueChange={(value) =>
											setPaymentMode(value as typeof paymentMode)
										}
									>
										<SelectTrigger id="payment-mode" className="w-full">
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="upfront">Adiantado</SelectItem>
											{service.allowsSuccessPayment && (
												<SelectItem value="on_success">No êxito</SelectItem>
											)}
										</SelectContent>
									</Select>
								</div>
							</div>

							<Separator />

							<div className="flex flex-col gap-4 rounded-lg border bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
								<div>
									<p className="text-sm text-muted-foreground">
										{customers.length} cliente(s) ×{" "}
										{formatCurrency(unitPriceInCents)}
									</p>
									<p className="text-2xl font-semibold tracking-tight">
										{formatCurrency(subtotal)}
									</p>
								</div>
								<Button
									size="lg"
									onClick={handleSubmit}
									disabled={createEnvio.isPending}
								>
									<Send className="size-4" />
									{createEnvio.isPending ? "Criando…" : "Criar envio"}
								</Button>
							</div>
						</CardContent>
					</Card>
				</>
			)}

			<Dialog
				open={documentNoticeOpen}
				onOpenChange={(open) => {
					if (open) setDocumentNoticeOpen(true);
				}}
			>
				<DialogContent showCloseButton={false} className="sm:max-w-lg">
					<DialogHeader>
						<DialogTitle className="flex items-center gap-2">
							<FileSignature className="size-5 text-primary" />
							{service?.documentTemplateUrl
								? "Assinatura de documento necessária"
								: "Aviso sobre este serviço"}
						</DialogTitle>
						{service?.documentTemplateUrl && (
							<DialogDescription>
								Este serviço exige um documento assinado pelo cliente. Baixe o
								arquivo abaixo, colha a assinatura do cliente e envie o
								documento assinado na hora da solicitação.
							</DialogDescription>
						)}
					</DialogHeader>

					{service?.warningMessage && (
						<div className="flex items-start gap-2 rounded-md border border-amber-500/50 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400">
							<AlertTriangle className="mt-0.5 size-4 shrink-0" />
							<p className="whitespace-pre-wrap">{service.warningMessage}</p>
						</div>
					)}

					{service?.documentTemplateUrl && (
						<iframe
							src={service.documentTemplateUrl}
							title="Documento para assinatura"
							className="h-72 w-full rounded-md border"
						/>
					)}

					<DialogFooter className="sm:justify-between">
						{service?.documentTemplateUrl && (
							<Button
								type="button"
								variant="outline"
								disabled={downloadingDocument}
								onClick={() =>
									downloadDocumentTemplate(
										service.documentTemplateUrl as string,
									)
								}
							>
								<Download className="size-4" />
								{downloadingDocument ? "Baixando…" : "Baixar documento"}
							</Button>
						)}
						<Button onClick={acknowledgeDocumentNotice}>Eu entendi</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</PageContainer>
	);
}

function CustomerDocumentCell({
	files,
	onChange,
}: {
	files: File[];
	onChange: (files: File[]) => void;
}) {
	const inputRef = useRef<HTMLInputElement>(null);

	function handleFilesSelected(selected: FileList | null) {
		if (!selected || selected.length === 0) return;
		const incoming = Array.from(selected);
		const availableSlots = MAX_DOCUMENT_FILES - files.length;
		const accepted = incoming.slice(0, availableSlots);
		const rejectedCount = incoming.length - accepted.length;
		if (rejectedCount > 0) {
			toast.error(
				`Limite de ${MAX_DOCUMENT_FILES} arquivos por cliente — ${rejectedCount} arquivo(s) ignorado(s).`,
			);
		}
		if (accepted.length > 0) onChange([...files, ...accepted]);
	}

	function removeFile(index: number) {
		onChange(files.filter((_, i) => i !== index));
	}

	return (
		<div className="flex items-center gap-2">
			<input
				ref={inputRef}
				type="file"
				multiple
				className="hidden"
				onChange={(event) => {
					handleFilesSelected(event.target.files);
					event.target.value = "";
				}}
			/>
			{files.length === 0 ? (
				<Button
					type="button"
					variant="outline"
					size="sm"
					onClick={() => inputRef.current?.click()}
				>
					<Paperclip className="size-3.5" />
					Anexar
				</Button>
			) : (
				<Popover>
					<PopoverTrigger asChild>
						<Button type="button" variant="outline" size="sm">
							<Paperclip className="size-3.5" />
							{files.length} arquivo(s)
						</Button>
					</PopoverTrigger>
					<PopoverContent className="w-64 space-y-2" align="start">
						<ul className="space-y-1">
							{files.map((file, index) => (
								<li
									key={`${file.name}-${file.size}-${file.lastModified}`}
									className="flex items-center justify-between gap-2 text-xs"
								>
									<span className="truncate">{file.name}</span>
									<Button
										type="button"
										variant="ghost"
										size="icon"
										className="size-6 shrink-0"
										aria-label="Remover anexo"
										onClick={() => removeFile(index)}
									>
										<X className="size-3.5" />
									</Button>
								</li>
							))}
						</ul>
						<Button
							type="button"
							variant="outline"
							size="sm"
							className="w-full"
							disabled={files.length >= MAX_DOCUMENT_FILES}
							onClick={() => inputRef.current?.click()}
						>
							Adicionar mais
						</Button>
					</PopoverContent>
				</Popover>
			)}
		</div>
	);
}

function ManualCustomerForm({
	fields,
	values,
	onChange,
	onAdd,
}: {
	fields: ServiceRequestField[];
	values: Record<string, string>;
	onChange: (
		updater: (prev: Record<string, string>) => Record<string, string>,
	) => void;
	onAdd: () => void;
}) {
	return (
		<div className="space-y-4">
			<div className="grid grid-cols-2 gap-x-3 gap-y-4">
				{fields.map((field) => (
					<div
						key={field.id}
						className={field.width === "full" ? "col-span-2" : undefined}
					>
						<Label className="mb-1.5 text-xs font-medium text-muted-foreground">
							{field.label}
							{field.required && <span className="text-destructive"> *</span>}
						</Label>
						<TypedFieldInput
							type={field.type}
							placeholder={field.placeholder ?? field.label}
							value={values[field.id] ?? ""}
							onChange={(value) =>
								onChange((prev) => ({ ...prev, [field.id]: value }))
							}
						/>
					</div>
				))}
			</div>
			<Button type="button" variant="outline" onClick={onAdd}>
				<UserPlus className="size-4" />
				Adicionar à lista
			</Button>
		</div>
	);
}

function PlanilhaUploadPanel({
	fieldNames,
	onUpload,
}: {
	fieldNames: string[];
	onUpload: (file: File) => void;
}) {
	return (
		<div className="space-y-2 rounded-md border border-dashed p-6 text-center">
			<FileSpreadsheet className="mx-auto size-8 text-muted-foreground" />
			<div>
				<label className="inline-flex cursor-pointer items-center text-sm font-medium text-primary hover:underline">
					Selecionar planilha
					<input
						type="file"
						accept=".xlsx,.xls,.csv"
						className="hidden"
						onChange={(event) => {
							const file = event.target.files?.[0];
							if (file) onUpload(file);
							event.target.value = "";
						}}
					/>
				</label>
			</div>
			<p className="text-xs text-muted-foreground">
				Colunas esperadas: {fieldNames.join(", ")}
			</p>
		</div>
	);
}
