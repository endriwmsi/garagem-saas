import { createFileRoute } from "@tanstack/react-router";
import { useRef } from "react";
import { toast } from "sonner";
import { CoverImageUploader } from "#/domain/servicos/components/cover-image-uploader";
import { DocumentFieldEditor } from "#/domain/servicos/components/document-field-editor";
import { ServiceForm } from "#/domain/servicos/components/service-form";
import {
	useRemoveDocumentTemplate,
	useRemoveSignatureTemplate,
	useService,
	useSetDocumentPositions,
	useToggleServiceActive,
	useUpdateService,
	useUploadCoverImage,
	useUploadDocumentTemplate,
	useUploadSignatureTemplate,
} from "#/domain/servicos/hooks/use-services";
import type { CreateServiceInput } from "#/domain/servicos/schemas/service";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Badge } from "#/shared/components/ui/badge";
import { Button } from "#/shared/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "#/shared/components/ui/card";
import { Label } from "#/shared/components/ui/label";
import { Separator } from "#/shared/components/ui/separator";
import { optimizeImageFile } from "#/shared/lib/image-optimize";

export const Route = createFileRoute(
	"/(dashboard)/(admin)/gerenciar-servicos/$serviceId/",
)({
	head: () => ({
		meta: [
			{ title: "Editar serviço — Abyo" },
			{
				name: "description",
				content: "Edite os campos e configurações do serviço.",
			},
		],
	}),
	component: EditarServicoPage,
});

function EditarServicoPage() {
	const { serviceId } = Route.useParams();
	const serviceQuery = useService(serviceId);
	const updateService = useUpdateService();
	const uploadCover = useUploadCoverImage();
	const uploadSignatureTemplate = useUploadSignatureTemplate();
	const setDocumentPositions = useSetDocumentPositions();
	const removeSignatureTemplate = useRemoveSignatureTemplate();
	const uploadDocumentTemplate = useUploadDocumentTemplate();
	const removeDocumentTemplate = useRemoveDocumentTemplate();
	const toggleServiceActive = useToggleServiceActive();
	const templateInputRef = useRef<HTMLInputElement>(null);
	const documentTemplateInputRef = useRef<HTMLInputElement>(null);

	if (serviceQuery.isPending) {
		return (
			<PageContainer>
				<p className="text-muted-foreground">Carregando…</p>
			</PageContainer>
		);
	}

	if (!serviceQuery.data) {
		return (
			<PageContainer>
				<p className="text-muted-foreground">Serviço não encontrado.</p>
			</PageContainer>
		);
	}

	const { service, fields, planIds } = serviceQuery.data;

	const defaultValues: CreateServiceInput = {
		title: service.title,
		slug: service.slug,
		description: service.description ?? "",
		warningMessage: service.warningMessage ?? "",
		basePriceInCents: service.basePriceInCents,
		category: service.category,
		icon: service.icon,
		associacaoId: service.associacaoId,
		requiresDocument: service.requiresDocument,
		allowsSuccessPayment: service.allowsSuccessPayment,
		publicLinkEnabled: service.publicLinkEnabled,
		requiresSignature: service.requiresSignature,
		requiresAcao: service.requiresAcao,
		allowsPlanilhaUpload: service.allowsPlanilhaUpload,
		availableToAllPlans: service.availableToAllPlans,
		planIds,
		fields: fields.map((field) => ({
			fieldId: field.id,
			name: field.name,
			label: field.label,
			placeholder: field.placeholder ?? undefined,
			type: field.type,
			required: field.required,
			width: field.width,
			options: field.options ?? undefined,
		})),
	};

	return (
		<PageContainer className="max-w-5xl">
			<PageHeader
				title="Editar serviço"
				actions={
					<div className="flex items-center gap-2">
						<Badge variant={service.isActive ? "outline" : "secondary"}>
							{service.isActive ? "Ativo" : "Inativo"}
						</Badge>
						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={toggleServiceActive.isPending}
							onClick={async () => {
								try {
									await toggleServiceActive.mutateAsync({
										id: serviceId,
										isActive: !service.isActive,
									});
									toast.success(
										service.isActive
											? "Serviço desativado."
											: "Serviço ativado.",
									);
								} catch (error) {
									console.error(error);
									toast.error(
										error instanceof Error
											? error.message
											: "Falha ao alterar o status do serviço.",
									);
								}
							}}
						>
							{service.isActive ? "Desativar" : "Ativar"}
						</Button>
					</div>
				}
			/>

			<div className="space-y-2">
				<Label>Capa</Label>
				<CoverImageUploader
					imageUrl={service.coverImageUrl}
					isUploading={uploadCover.isPending}
					onSelectFile={async (file) => {
						try {
							const optimized = await optimizeImageFile(file, {
								maxWidth: 1600,
								maxHeight: 900,
								quality: 0.82,
							});
							await uploadCover.mutateAsync({ serviceId, file: optimized });
							toast.success("Capa atualizada.");
						} catch (error) {
							toast.error(
								error instanceof Error
									? error.message
									: "Falha ao enviar a imagem.",
							);
						}
					}}
				/>
			</div>

			<Separator />

			<ServiceForm
				defaultValues={defaultValues}
				submitLabel="Salvar alterações"
				onSubmit={async (values) => {
					await updateService.mutateAsync({ ...values, id: serviceId });
				}}
				afterCapabilities={
					<>
						{service.requiresSignature && (
							<Card>
								<CardHeader>
									<CardTitle>Documento para assinatura</CardTitle>
									<CardDescription>
										Envie o PDF que o cliente vai assinar e arraste o campo até
										a posição onde a assinatura deve ser colada. Se quiser,
										também dá para posicionar qualquer campo do formulário no
										documento — os que não forem posicionados simplesmente não
										aparecem nele. Sem um documento próprio, o sistema continua
										gerando um PDF simples com os dados preenchidos e a
										assinatura.
									</CardDescription>
								</CardHeader>
								<CardContent className="space-y-4">
									<input
										ref={templateInputRef}
										type="file"
										accept="application/pdf"
										className="hidden"
										onChange={async (event) => {
											const file = event.target.files?.[0];
											event.target.value = "";
											if (!file) return;
											try {
												await uploadSignatureTemplate.mutateAsync({
													serviceId,
													file,
												});
												toast.success("Documento enviado.");
											} catch (error) {
												toast.error(
													error instanceof Error
														? error.message
														: "Falha ao enviar o documento.",
												);
											}
										}}
									/>
									<div className="flex items-center gap-2">
										<Button
											type="button"
											variant="outline"
											size="sm"
											disabled={uploadSignatureTemplate.isPending}
											onClick={() => templateInputRef.current?.click()}
										>
											{uploadSignatureTemplate.isPending
												? "Enviando…"
												: service.signatureTemplateUrl
													? "Trocar documento"
													: "Enviar documento"}
										</Button>
										{service.signatureTemplateUrl && (
											<Button
												type="button"
												variant="ghost"
												size="sm"
												disabled={removeSignatureTemplate.isPending}
												onClick={async () => {
													try {
														await removeSignatureTemplate.mutateAsync(
															serviceId,
														);
														toast.success("Documento removido.");
													} catch (error) {
														toast.error(
															error instanceof Error
																? error.message
																: "Falha ao remover o documento.",
														);
													}
												}}
											>
												Remover
											</Button>
										)}
									</div>

									{service.signatureTemplateUrl && (
										<DocumentFieldEditor
											key={service.signatureTemplateUrl}
											templateUrl={service.signatureTemplateUrl}
											serviceFields={fields.map((field) => ({
												id: field.id,
												label: field.label,
											}))}
											signaturePosition={service.signatureFieldPosition}
											fieldPositions={service.documentFieldPositions ?? []}
											isSaving={setDocumentPositions.isPending}
											onSave={async ({ signaturePosition, fieldPositions }) => {
												try {
													await setDocumentPositions.mutateAsync({
														serviceId,
														signaturePosition,
														fieldPositions,
													});
													toast.success("Posições salvas.");
												} catch (error) {
													toast.error(
														error instanceof Error
															? error.message
															: "Falha ao salvar as posições.",
													);
												}
											}}
										/>
									)}
								</CardContent>
							</Card>
						)}

						<Card>
							<CardHeader>
								<CardTitle>
									Documento para o cliente assinar e reenviar
								</CardTitle>
								<CardDescription>
									Envie o PDF que o member vai baixar, colher a assinatura
									física do cliente e reenviar na plataforma na hora da
									solicitação. Ao selecionar este serviço em "Novo envio", o
									member vê um aviso com o preview e o botão de download deste
									documento.
								</CardDescription>
							</CardHeader>
							<CardContent className="space-y-4">
								<input
									ref={documentTemplateInputRef}
									type="file"
									accept="application/pdf"
									className="hidden"
									onChange={async (event) => {
										const file = event.target.files?.[0];
										event.target.value = "";
										if (!file) return;
										try {
											await uploadDocumentTemplate.mutateAsync({
												serviceId,
												file,
											});
											toast.success("Documento enviado.");
										} catch (error) {
											toast.error(
												error instanceof Error
													? error.message
													: "Falha ao enviar o documento.",
											);
										}
									}}
								/>
								<div className="flex items-center gap-2">
									<Button
										type="button"
										variant="outline"
										size="sm"
										disabled={uploadDocumentTemplate.isPending}
										onClick={() => documentTemplateInputRef.current?.click()}
									>
										{uploadDocumentTemplate.isPending
											? "Enviando…"
											: service.documentTemplateUrl
												? "Trocar documento"
												: "Enviar documento"}
									</Button>
									{service.documentTemplateUrl && (
										<Button
											type="button"
											variant="ghost"
											size="sm"
											disabled={removeDocumentTemplate.isPending}
											onClick={async () => {
												try {
													await removeDocumentTemplate.mutateAsync(serviceId);
													toast.success("Documento removido.");
												} catch (error) {
													toast.error(
														error instanceof Error
															? error.message
															: "Falha ao remover o documento.",
													);
												}
											}}
										>
											Remover
										</Button>
									)}
								</div>

								{service.documentTemplateUrl && (
									<iframe
										src={service.documentTemplateUrl}
										title="Documento para o cliente assinar"
										className="h-72 w-full rounded-md border"
									/>
								)}
							</CardContent>
						</Card>
					</>
				}
			/>
		</PageContainer>
	);
}
