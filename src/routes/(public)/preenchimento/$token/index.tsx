import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { SignaturePad } from "#/domain/preenchimento-publico/components/signature-pad";
import {
	useCompleteSubmission,
	useDocumentUpload,
	useSignatureUpload,
	useSubmission,
	useSubmitFields,
} from "#/domain/preenchimento-publico/hooks/use-submission";
import { TypedFieldInput } from "#/shared/components/typed-field-input";
import { Button } from "#/shared/components/ui/button";

export const Route = createFileRoute("/(public)/preenchimento/$token/")({
	head: () => ({
		meta: [
			{ title: "Preenchimento de documento — Abyo" },
			{
				name: "description",
				content: "Preencha e assine seu documento.",
			},
		],
	}),
	component: PreenchimentoPage,
});

function PreenchimentoPage() {
	const { token } = Route.useParams();
	const submissionQuery = useSubmission(token);
	const submitFields = useSubmitFields(token);
	const signatureUpload = useSignatureUpload(token);
	const documentUpload = useDocumentUpload(token);
	const completeSubmission = useCompleteSubmission(token);

	const [step, setStep] = useState<"fields" | "signature">("fields");
	const [fieldValues, setFieldValues] = useState<Record<string, string>>({});
	const [initialized, setInitialized] = useState(false);

	const data = submissionQuery.data;

	if (data && !initialized) {
		setFieldValues(data.fieldValues);
		setInitialized(true);
	}

	if (submissionQuery.isLoading) {
		return (
			<div className="flex min-h-screen items-center justify-center p-8">
				<p className="text-muted-foreground">Carregando...</p>
			</div>
		);
	}

	if (submissionQuery.isError || !data) {
		return (
			<div className="flex min-h-screen items-center justify-center p-8">
				<div className="max-w-md space-y-2 text-center">
					<h1 className="text-2xl font-semibold">Link inválido</h1>
					<p className="text-muted-foreground">
						{submissionQuery.error instanceof Error
							? submissionQuery.error.message
							: "Este link não existe ou expirou."}
					</p>
				</div>
			</div>
		);
	}

	const { submission, service, fields, documents } = data;

	async function handleSubmitFields() {
		try {
			const result = await submitFields.mutateAsync({ fieldValues });
			toast.success("Dados enviados.");
			if (!result.done) setStep("signature");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao enviar os dados.",
			);
		}
	}

	async function handleSignature(pngBlob: Blob) {
		try {
			await signatureUpload.mutateAsync(pngBlob);
			toast.success("Assinatura registrada.");
		} catch (error) {
			toast.error(
				error instanceof Error
					? error.message
					: "Falha ao registrar assinatura.",
			);
		}
	}

	async function handleDocumentUpload(file: File) {
		try {
			await documentUpload.mutateAsync(file);
			toast.success("Documento enviado.");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao enviar documento.",
			);
		}
	}

	async function handleComplete() {
		try {
			await completeSubmission.mutateAsync();
			toast.success("Preenchimento concluído.");
		} catch (error) {
			toast.error(
				error instanceof Error ? error.message : "Falha ao concluir.",
			);
		}
	}

	if (submission.status === "documentos_enviados") {
		return (
			<div className="flex min-h-screen items-center justify-center p-8">
				<div className="w-full max-w-lg space-y-4 text-center">
					<h1 className="text-2xl font-semibold">Tudo certo!</h1>
					<p className="text-muted-foreground">
						Seus dados, assinatura e documentos foram recebidos.
					</p>
					{submission.signedDocumentUrl && (
						<iframe
							src={submission.signedDocumentUrl}
							title="Documento assinado"
							className="h-96 w-full rounded-md border"
						/>
					)}
				</div>
			</div>
		);
	}

	if (submission.status === "preenchido") {
		if (!service.requiresDocument) {
			return (
				<div className="flex min-h-screen items-center justify-center p-8">
					<div className="w-full max-w-lg space-y-4 text-center">
						<h1 className="text-2xl font-semibold">Tudo certo!</h1>
						<p className="text-muted-foreground">
							Seus dados foram recebidos com sucesso.
						</p>
						{submission.signedDocumentUrl && (
							<iframe
								src={submission.signedDocumentUrl}
								title="Documento assinado"
								className="h-96 w-full rounded-md border"
							/>
						)}
					</div>
				</div>
			);
		}

		return (
			<div className="mx-auto max-w-lg space-y-6 p-8">
				<div className="space-y-1 text-center">
					<h1 className="text-2xl font-semibold">Envie seus documentos</h1>
					<p className="text-muted-foreground">
						Anexe os documentos solicitados para concluir.
					</p>
				</div>

				<div className="space-y-2 rounded-md border p-4">
					<input
						type="file"
						onChange={(event) => {
							const file = event.target.files?.[0];
							if (file) handleDocumentUpload(file);
							event.target.value = "";
						}}
					/>
					{documents.length > 0 && (
						<ul className="space-y-1 text-sm text-muted-foreground">
							{documents.map((document) => (
								<li key={document.id}>{document.name}</li>
							))}
						</ul>
					)}
				</div>

				<Button
					className="w-full"
					disabled={documents.length === 0 || completeSubmission.isPending}
					onClick={handleComplete}
				>
					Concluir
				</Button>
			</div>
		);
	}

	if (step === "signature" && service.requiresSignature) {
		return (
			<div className="mx-auto max-w-lg space-y-6 p-8">
				<div className="space-y-1 text-center">
					<h1 className="text-2xl font-semibold">Assine digitalmente</h1>
					<p className="text-muted-foreground">
						Desenhe sua assinatura na área abaixo.
					</p>
				</div>
				<SignaturePad
					onConfirm={handleSignature}
					disabled={signatureUpload.isPending}
				/>
			</div>
		);
	}

	return (
		<div className="mx-auto max-w-lg space-y-6 p-8">
			<div className="space-y-1 text-center">
				<h1 className="text-2xl font-semibold">{service.title}</h1>
				<p className="text-muted-foreground">
					Preencha seus dados para continuar.
				</p>
			</div>

			<div className="space-y-4">
				{fields.map((field) => (
					<div key={field.id} className="space-y-1">
						<span className="text-sm font-medium">{field.label}</span>
						<TypedFieldInput
							type={field.type}
							value={fieldValues[field.id] ?? ""}
							onChange={(value) =>
								setFieldValues((prev) => ({ ...prev, [field.id]: value }))
							}
						/>
					</div>
				))}
			</div>

			<Button
				className="w-full"
				disabled={submitFields.isPending}
				onClick={handleSubmitFields}
			>
				Continuar
			</Button>
		</div>
	);
}
