/**
 * `banned`/`banExpires` são campos autorais (não o plugin `admin` do Better
 * Auth — ver CLAUDE.md), então nada os checa automaticamente no sign-in nem
 * nas sessões: sem isso, um usuário banido loga de novo normalmente (a
 * sessão ativa no momento do banimento é revogada em `ban-member.ts`/
 * `ban-seat.ts`, mas nada impede criar uma sessão nova depois). Puro e
 * client-safe (usado no client de login e no `authMiddleware` do servidor).
 */
export function isBanned(user: {
	banned: boolean;
	banExpires?: Date | string | null;
}): boolean {
	if (!user.banned) return false;
	if (!user.banExpires) return true;
	return new Date(user.banExpires) > new Date();
}
