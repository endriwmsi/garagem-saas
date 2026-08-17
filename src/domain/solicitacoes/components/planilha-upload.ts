import * as XLSX from "xlsx";

/**
 * Parsing roda no client (SheetJS) — cada linha vira um
 * `service_request_customer`, as colunas que baterem com `form_field.name`
 * viram `service_request_field_value` (seção 5.4). O arquivo nunca passa
 * pelo servidor, só o array já estruturado.
 */
export function parsePlanilhaFile(
	file: File,
): Promise<Record<string, string>[]> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();

		reader.onload = (event) => {
			try {
				const data = event.target?.result;
				const workbook = XLSX.read(data, { type: "array" });
				const sheet = workbook.Sheets[workbook.SheetNames[0]];
				const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet, {
					defval: "",
				});
				resolve(rows);
			} catch (error) {
				reject(
					error instanceof Error
						? error
						: new Error("Falha ao ler a planilha."),
				);
			}
		};

		reader.onerror = () =>
			reject(reader.error ?? new Error("Falha ao ler o arquivo."));
		reader.readAsArrayBuffer(file);
	});
}
