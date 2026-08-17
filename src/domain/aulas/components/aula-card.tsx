import { IconPlayerPlayFilled } from "@tabler/icons-react";
import { useState } from "react";
import { Card, CardHeader, CardTitle } from "#/shared/components/ui/card";
import {
	Dialog,
	DialogContent,
	DialogTitle,
} from "#/shared/components/ui/dialog";
import {
	extractYoutubeId,
	getYoutubeEmbedUrl,
	getYoutubeThumbnailUrl,
} from "../lib/youtube";

type AulaCardProps = {
	title: string;
	youtubeUrl: string;
};

export function AulaCard({ title, youtubeUrl }: AulaCardProps) {
	const [open, setOpen] = useState(false);
	const videoId = extractYoutubeId(youtubeUrl);

	return (
		<>
			<Card
				className="group cursor-pointer overflow-hidden py-0"
				onClick={() => setOpen(true)}
			>
				<div className="relative aspect-video w-full overflow-hidden bg-muted">
					{videoId ? (
						<img
							src={getYoutubeThumbnailUrl(videoId)}
							alt=""
							className="h-full w-full object-cover transition-transform group-hover:scale-105"
						/>
					) : (
						<div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
							Sem miniatura
						</div>
					)}
					<div className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 transition-opacity group-hover:opacity-100">
						<IconPlayerPlayFilled className="size-10 text-white drop-shadow" />
					</div>
				</div>
				<CardHeader>
					<CardTitle className="line-clamp-2 text-sm">{title}</CardTitle>
				</CardHeader>
			</Card>

			{videoId && (
				<Dialog open={open} onOpenChange={setOpen}>
					<DialogContent className="overflow-hidden p-0 sm:max-w-3xl lg:max-w-5xl">
						<DialogTitle className="sr-only">{title}</DialogTitle>
						<div className="aspect-video w-full">
							<iframe
								className="h-full w-full"
								src={open ? getYoutubeEmbedUrl(videoId) : undefined}
								title={title}
								allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
								allowFullScreen
							/>
						</div>
					</DialogContent>
				</Dialog>
			)}
		</>
	);
}
