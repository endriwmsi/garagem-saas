import { zipSync } from "fflate";
import * as XLSX from "xlsx";
import type { getFichasForExtraction } from "../server/get-fichas-for-extraction";

type ExtractionData = Awaited<ReturnType<typeof getFichasForExtraction>>;

const STATUS_LABEL: Record<string, string> = {
	aguardando: "Aguardando",
	em_analise: "Em análise",
	aprovado: "Aprovado",
	reprovado: "Reprovado",
	baixas_iniciadas: "Baixas iniciadas",
	baixas_completas: "Baixas completas",
	baixas_negadas: "Baixas negadas",
	entrar_em_contato: "Entrar em contato",
};

const PAYMENT_STATUS_LABEL: Record<string, string> = {
	pending: "Pendente",
	confirmed: "Confirmado",
	overdue: "Atrasado",
	refunded: "Reembolsado",
	failed: "Falhou",
};

function sanitizeFileNamePart(value: string): string {
	return value.replace(/\D/g, "") || value.replace(/[^a-zA-Z0-9-]/g, "_");
}

function extensionFromName(name: string): string {
	const parts = name.split(".");
	return parts.length > 1 ? (parts.pop() as string) : "bin";
}

function formatCurrency(cents: number): string {
	return (cents / 100).toLocaleString("pt-BR", {
		style: "currency",
		currency: "BRL",
	});
}

function buildWorkbook(data: ExtractionData): Uint8Array {
	const fieldLabels: string[] = [];
	for (const customer of data.customers) {
		for (const field of customer.fieldValues) {
			if (!fieldLabels.includes(field.label)) fieldLabels.push(field.label);
		}
	}

	const rows = data.customers.map((customer) => {
		const row: Record<string, string> = {
			Nome: customer.nome ?? "",
			Documento: customer.documento ?? "",
			Status: STATUS_LABEL[customer.status] ?? customer.status,
			Observação: customer.observacao ?? "",
			Parceiro: customer.partnerName,
			"Valor pago pelo parceiro": formatCurrency(customer.unitPriceInCents),
			"Status do pagamento": customer.paid
				? "Pago"
				: (PAYMENT_STATUS_LABEL[customer.paymentStatus] ??
					customer.paymentStatus),
			"Pendente no êxito":
				!customer.paid &&
				customer.paymentStatus === "pending" &&
				customer.paymentMode === "on_success"
					? "Sim"
					: "Não",
		};
		for (const label of fieldLabels) {
			const value = customer.fieldValues.find((f) => f.label === label)?.value;
			row[label] = value ?? "";
		}
		row["Criado em"] = customer.createdAt.toLocaleDateString("pt-BR");
		return row;
	});

	const worksheet = XLSX.utils.json_to_sheet(rows);
	const workbook = XLSX.utils.book_new();
	XLSX.utils.book_append_sheet(workbook, worksheet, "Clientes");
	// `type: "array"` devolve um `ArrayBuffer` cru em runtime (não um
	// `Uint8Array`, apesar do nome) — sem esse wrap, `zipSync` (que espera
	// `Uint8Array` de verdade) grava uma entrada vazia/corrompida no zip.
	const buffer = XLSX.write(workbook, {
		type: "array",
		bookType: "xlsx",
	}) as ArrayBuffer;
	return new Uint8Array(buffer);
}

function downloadBytes(bytes: Uint8Array, mimeType: string, fileName: string) {
	// `Uint8Array<ArrayBufferLike>` (retorno de zipSync/XLSX.write) não bate com
	// o tipo `BlobPart` do lib.dom (que exige `ArrayBuffer`, não
	// `SharedArrayBuffer`) — uma cópia via `.slice()` sempre tem um
	// `ArrayBuffer` "puro" por baixo.
	const blob = new Blob([bytes.slice()], { type: mimeType });
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement("a");
	anchor.href = url;
	anchor.download = fileName;
	anchor.click();
	URL.revokeObjectURL(url);
}

/**
 * Monta e baixa a extração no client (mesmo padrão de `planilha-upload.ts` —
 * SheetJS roda no browser, nunca no Worker). Sem assinatura/arquivo exigido
 * pelo serviço, é só a planilha; caso contrário, planilha + arquivos de cada
 * cliente (prefixados pelo próprio documento) num zip — os arquivos já têm
 * URL pública no S3, então o browser busca cada um diretamente.
 */
export async function buildAndDownloadExtraction(
	data: ExtractionData,
): Promise<void> {
	const workbookBytes = buildWorkbook(data);
	const slug = data.service.title
		.toLowerCase()
		.normalize("NFD")
		.replace(/[̀-ͯ]/g, "")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/(^-|-$)/g, "");
	const xlsxName = `clientes-${slug || "servico"}.xlsx`;

	if (!data.service.requiresDocument && !data.service.requiresSignature) {
		downloadBytes(
			workbookBytes,
			"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
			xlsxName,
		);
		return;
	}

	const files: Record<string, Uint8Array> = {
		[xlsxName]: workbookBytes,
	};

	for (const customer of data.customers) {
		const prefix = sanitizeFileNamePart(customer.documento ?? customer.id);

		for (const [index, document] of customer.documents.entries()) {
			const response = await fetch(document.url);
			const bytes = new Uint8Array(await response.arrayBuffer());
			const suffix = index === 0 ? "" : `-${index + 1}`;
			const ext = extensionFromName(document.name);
			files[`${prefix}-arquivo${suffix}.${ext}`] = bytes;
		}

		if (customer.signedDocumentUrl) {
			const response = await fetch(customer.signedDocumentUrl);
			const bytes = new Uint8Array(await response.arrayBuffer());
			files[`${prefix}-documento-assinado.pdf`] = bytes;
		}
	}

	const zipped = zipSync(files);
	downloadBytes(zipped, "application/zip", `extracao-${slug || "servico"}.zip`);
}
