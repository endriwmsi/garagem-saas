// Aceita `youtu.be/ID`, `youtube.com/watch?v=ID`, `youtube.com/embed/ID` e
// `youtube.com/shorts/ID` — qualquer outro formato retorna null (schema
// rejeita como URL inválida).
const YOUTUBE_ID_PATTERN =
	/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/;

export function extractYoutubeId(url: string): string | null {
	const match = url.match(YOUTUBE_ID_PATTERN);
	return match ? match[1] : null;
}

export function getYoutubeThumbnailUrl(videoId: string): string {
	return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

export function getYoutubeEmbedUrl(videoId: string): string {
	return `https://www.youtube.com/embed/${videoId}`;
}
