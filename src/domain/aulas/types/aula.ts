export type AulaRow = {
	id: string;
	title: string;
	youtubeUrl: string;
	description: string | null;
	order: number;
	active: boolean;
	seatOnly: boolean;
};
