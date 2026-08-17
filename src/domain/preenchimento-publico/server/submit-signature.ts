import { createServerFn } from "@tanstack/react-start";
import { asc, eq } from "drizzle-orm";
import { jsPDF } from "jspdf";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { db, schema } from "#/core/db";
import type { DocumentFieldPosition } from "#/domain/servicos/schemas/service";
import { uploadObject } from "#/shared/lib/s3";
import { submitSignatureSchema } from "../schemas/submission";
import { findSubmissionByToken } from "./find-submission";

function arrayBufferToBase64(buffer: ArrayBuffer): string {
	const bytes = new Uint8Array(buffer);
	let binary = "";
	const chunkSize = 0x8000;
	for (let i = 0; i < bytes.length; i += chunkSize) {
		binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
	}
	return btoa(binary);
}

function randomRetroactiveDate(): Date {
	const daysAgo = Math.floor(Math.random() * 60);
	return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
}

type FieldPosition = {
	page: number;
	xPct: number;
	yPct: number;
	widthPct: number;
	heightPct: number;
};

/**
 * Cola a assinatura e os form_fields que o seat escolheu incluir no
 * documento próprio dele (seção 5.6-bis), nas posições definidas no editor
 * — sem sintetizar nada, o PDF final é o template do seat com a assinatura
 * (e os campos, se configurados) colados em cima. As posições guardam
 * percentuais da página com origem no canto superior esquerdo (convenção do
 * preview em canvas); pdf-lib mede a partir do canto inferior esquerdo, daí
 * a inversão do eixo Y.
 */
async function composeSignatureOnTemplate(
	templateUrl: string,
	signaturePosition: FieldPosition,
	fieldPositions: DocumentFieldPosition[],
	valueByFieldId: Map<string, string>,
	signatureBuffer: ArrayBuffer,
): Promise<ArrayBuffer> {
	const templateResponse = await fetch(templateUrl);
	const templateBytes = await templateResponse.arrayBuffer();
	const pdfDoc = await PDFDocument.load(templateBytes);
	const pages = pdfDoc.getPages();

	function pageFor(position: FieldPosition) {
		const pageIndex = Math.min(
			Math.max(position.page - 1, 0),
			pages.length - 1,
		);
		return pages[pageIndex];
	}

	const signaturePage = pageFor(signaturePosition);
	const { width: sigPageWidth, height: sigPageHeight } =
		signaturePage.getSize();

	const pngImage = await pdfDoc.embedPng(new Uint8Array(signatureBuffer));
	const boxWidth = signaturePosition.widthPct * sigPageWidth;
	const boxHeight = signaturePosition.heightPct * sigPageHeight;
	const x = signaturePosition.xPct * sigPageWidth;
	const y = sigPageHeight - signaturePosition.yPct * sigPageHeight - boxHeight;
	signaturePage.drawImage(pngImage, {
		x,
		y,
		width: boxWidth,
		height: boxHeight,
	});

	if (fieldPositions.length > 0) {
		const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
		for (const position of fieldPositions) {
			const value = valueByFieldId.get(position.formFieldId);
			if (!value) continue;

			const fieldPage = pageFor(position);
			const { width: pageWidth, height: pageHeight } = fieldPage.getSize();
			const fieldBoxHeight = position.heightPct * pageHeight;
			const fieldX = position.xPct * pageWidth;
			const fieldY = pageHeight - position.yPct * pageHeight - fieldBoxHeight;
			const fontSize = Math.min(14, Math.max(7, fieldBoxHeight * 0.7));

			fieldPage.drawText(value, {
				x: fieldX,
				y: fieldY + (fieldBoxHeight - fontSize) / 2,
				size: fontSize,
				font,
			});
		}
	}

	const pdfBytes = await pdfDoc.save();
	return pdfBytes.slice().buffer;
}

/**
 * Monta o PDF final e salva no S3 (seção 5.6). Com template próprio do
 * seat, cola a assinatura na posição definida no editor; sem template, gera
 * o PDF sintético de sempre (dados preenchidos + imagem da assinatura).
 * `retroactiveDate` é sorteada aqui e usada só na linha "Local e data" do
 * documento sintético — não tem relação com `signedAt` (o timestamp real
 * fica em `signedAt`, intacto para auditoria).
 */
export const submitSignature = createServerFn({ method: "POST" })
	.validator(submitSignatureSchema)
	.handler(async ({ data }) => {
		const { submission, customer, service } = await findSubmissionByToken(
			data.token,
		);

		if (!service.requiresSignature) {
			throw new Error("Este serviço não exige assinatura.");
		}
		if (submission.status !== "aguardando_preenchimento") {
			throw new Error("Este link já foi assinado.");
		}

		const retroactiveDate = randomRetroactiveDate();

		const signatureResponse = await fetch(data.signatureUrl);
		const signatureBuffer = await signatureResponse.arrayBuffer();

		const fields = await db
			.select()
			.from(schema.formField)
			.where(eq(schema.formField.serviceId, service.id))
			.orderBy(asc(schema.formField.order));

		const fieldValues = await db
			.select()
			.from(schema.serviceRequestFieldValue)
			.where(eq(schema.serviceRequestFieldValue.customerId, customer.id));

		const valueByFieldId = new Map(
			fieldValues.map((fv) => [fv.formFieldId, fv.value ?? ""]),
		);

		let pdfBuffer: ArrayBuffer;

		if (service.signatureTemplateUrl && service.signatureFieldPosition) {
			pdfBuffer = await composeSignatureOnTemplate(
				service.signatureTemplateUrl,
				service.signatureFieldPosition,
				service.documentFieldPositions ?? [],
				valueByFieldId,
				signatureBuffer,
			);
		} else {
			const signatureBase64 = arrayBufferToBase64(signatureBuffer);

			const doc = new jsPDF();
			let y = 20;

			doc.setFontSize(16);
			doc.text(service.title, 20, y);
			y += 10;

			doc.setFontSize(11);
			if (customer.nome) {
				doc.text(`Nome: ${customer.nome}`, 20, y);
				y += 7;
			}
			if (customer.documento) {
				doc.text(`Documento: ${customer.documento}`, 20, y);
				y += 7;
			}
			y += 3;

			for (const field of fields) {
				const value = valueByFieldId.get(field.id) ?? "";
				doc.text(`${field.label}: ${value}`, 20, y);
				y += 7;
			}

			y += 10;
			doc.text(
				`Local e data: ${retroactiveDate.toLocaleDateString("pt-BR")}`,
				20,
				y,
			);
			y += 15;

			doc.text("Assinatura:", 20, y);
			y += 5;
			doc.addImage(
				`data:image/png;base64,${signatureBase64}`,
				"PNG",
				20,
				y,
				60,
				30,
			);

			pdfBuffer = doc.output("arraybuffer");
		}

		const pdfKey = `submissions/${submission.id}/documento-assinado.pdf`;
		const signedDocumentUrl = await uploadObject(
			pdfKey,
			pdfBuffer,
			"application/pdf",
		);

		await db
			.update(schema.publicSubmission)
			.set({
				signatureUrl: data.signatureUrl,
				signedDocumentUrl,
				signedAt: new Date(),
				retroactiveDate,
				status: "preenchido",
			})
			.where(eq(schema.publicSubmission.id, submission.id));

		return { success: true as const, signedDocumentUrl };
	});
