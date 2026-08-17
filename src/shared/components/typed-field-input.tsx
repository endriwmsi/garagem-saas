import { CurrencyInput } from "#/shared/components/ui/currency-input";
import { DocumentInput } from "#/shared/components/ui/document-input";
import { Input } from "#/shared/components/ui/input";
import { PhoneInput } from "#/shared/components/ui/phone-input";

export type FieldInputType = "text" | "currency" | "phone" | "cpf" | "cnpj";

interface TypedFieldInputProps {
	type: FieldInputType;
	value: string;
	onChange: (value: string) => void;
	placeholder?: string;
}

/**
 * Escolhe o input certo para cada tipo de campo do form builder (seção
 * 5.3 — tipos reduzidos a texto, valor monetário, telefone e CPF/CNPJ).
 * O valor sempre trafega como string (bate com `service_request_field_value.value`
 * e com `Record<formFieldId, string>` no envio) — dígitos puros para
 * telefone/CPF/CNPJ, centavos para valor monetário.
 */
export function TypedFieldInput({
	type,
	value,
	onChange,
	placeholder,
}: TypedFieldInputProps) {
	switch (type) {
		case "currency":
			return (
				<CurrencyInput
					value={value ? Number(value) : 0}
					onChange={(cents) => onChange(String(cents))}
				/>
			);
		case "phone":
			return <PhoneInput value={value} onChange={onChange} />;
		// "cpf" e "cnpj" são tratados como o mesmo campo "Documento" — a
		// distinção entre os dois só existia em serviços criados antes da
		// unificação; o input detecta o tipo sozinho pela contagem de dígitos.
		case "cpf":
		case "cnpj":
			return (
				<DocumentInput
					documentType="auto"
					placeholder={placeholder}
					value={value}
					onChange={onChange}
				/>
			);
		default:
			return (
				<Input
					placeholder={placeholder}
					value={value}
					onChange={(event) => onChange(event.target.value)}
				/>
			);
	}
}
