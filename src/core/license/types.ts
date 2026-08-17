// Shape do payload assinado da licença (seção 3). `features` é uma lista
// aberta de strings — cada feature nova do produto é só um valor a mais
// aceito aqui, sem precisar de migração de schema.
export interface LicensePayload {
	instanceId: string;
	plan: string;
	maxSeats: number;
	maxUsers: number;
	features: string[];
	issuedAt: string; // ISO date
	expiresAt: string; // ISO date
}
