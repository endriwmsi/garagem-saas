/**
 * Códigos de erro lançados por `capacity.ts`/`index.ts` (seção 3/4) chegam ao
 * client como `Error.message` cru (ex.: "USER_LIMIT_REACHED") — este mapa
 * traduz pra texto amigável nas telas que capturam esses erros. Client-safe,
 * sem import de `db`.
 */
export const LICENSE_ERROR_MESSAGES: Record<string, string> = {
	USER_LIMIT_REACHED:
		"Limite de usuários atingido. O admin precisa banir algum usuário para que você possa criar a conta.",
};

export function toFriendlyLicenseError(message: string): string {
	return LICENSE_ERROR_MESSAGES[message] ?? message;
}
