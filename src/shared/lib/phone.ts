import { unformatPhone } from "#/shared/components/ui/phone-input";

/**
 * Dígitos puros com "55" (código do Brasil) na frente — formato exigido por
 * APIs de disparo (WhatsApp etc). Não duplica se o valor já vier com 55.
 */
export function formatPhoneForDispatch(value: string): string {
	const digits = unformatPhone(value);
	if (digits.startsWith("+55")) {
		return digits;
	}
	return `+55${digits}`;
}
