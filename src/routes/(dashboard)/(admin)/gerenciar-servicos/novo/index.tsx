import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CoverImageUploader } from "#/domain/servicos/components/cover-image-uploader";
import { ServiceForm } from "#/domain/servicos/components/service-form";
import {
	useCreateService,
	useUploadCoverImage,
} from "#/domain/servicos/hooks/use-services";
import type { CreateServiceInput } from "#/domain/servicos/schemas/service";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";
import { Label } from "#/shared/components/ui/label";
import { Separator } from "#/shared/components/ui/separator";
import { optimizeImageFile } from "#/shared/lib/image-optimize";

export const Route = createFileRoute(
	"/(dashboard)/(admin)/gerenciar-servicos/novo/",
)({
	head: () => ({
		meta: [
			{ title: "Novo serviço — Abyo" },
			{
				name: "description",
				content: "Crie um novo serviço no catálogo.",
			},
		],
	}),
	component: NovoServicoPage,
});

const DEFAULT_VALUES: CreateServiceInput = {
	title: "",
	slug: "",
	description: "",
	warningMessage: "",
	basePriceInCents: 0,
	category: "servicos",
	icon: null,
	associacaoId: null,
	requiresDocument: false,
	allowsSuccessPayment: false,
	publicLinkEnabled: false,
	requiresSignature: false,
	requiresAcao: false,
	allowsPlanilhaUpload: false,
	availableToAllPlans: true,
	planIds: [],
	fields: [],
};

function NovoServicoPage() {
	const navigate = useNavigate();
	const createService = useCreateService();
	const uploadCover = useUploadCoverImage();

	// A capa fica "pendurada" localmente até o serviço existir — o upload
	// pra S3 exige um serviceId no path da key (ver get-cover-upload-url.ts),
	// que só existe depois que `createService` retorna. O envio real
	// acontece em `onSubmit`, entre criar o serviço e navegar pra edição.
	const [coverFile, setCoverFile] = useState<File | null>(null);
	const [coverPreview, setCoverPreview] = useState<string | null>(null);

	useEffect(() => {
		return () => {
			if (coverPreview) URL.revokeObjectURL(coverPreview);
		};
	}, [coverPreview]);

	async function handleCoverSelect(file: File) {
		const optimized = await optimizeImageFile(file, {
			maxWidth: 640,
			maxHeight: 257,
			quality: 0.82,
		});
		setCoverFile(optimized);
		setCoverPreview(URL.createObjectURL(optimized));
	}

	function handleCoverRemove() {
		setCoverFile(null);
		setCoverPreview(null);
	}

	return (
		<PageContainer className="max-w-5xl">
			<PageHeader
				title="Novo serviço"
				description="Configure o catálogo, o preço e os campos que os members vão preencher ao solicitar este serviço."
			/>

			<div className="space-y-2">
				<Label>Capa (opcional)</Label>
				<CoverImageUploader
					imageUrl={coverPreview}
					onSelectFile={handleCoverSelect}
					onRemove={coverPreview ? handleCoverRemove : undefined}
				/>
			</div>

			<Separator />

			<ServiceForm
				defaultValues={DEFAULT_VALUES}
				submitLabel="Criar serviço"
				onSubmit={async (values) => {
					const service = await createService.mutateAsync(values);
					if (coverFile) {
						try {
							await uploadCover.mutateAsync({
								serviceId: service.id,
								file: coverFile,
							});
						} catch {
							toast.error(
								"Serviço criado, mas a capa não pôde ser enviada. Tente novamente na tela de edição.",
							);
						}
					}
					await navigate({
						to: "/gerenciar-servicos/$serviceId",
						params: { serviceId: service.id },
					});
				}}
			/>
		</PageContainer>
	);
}
