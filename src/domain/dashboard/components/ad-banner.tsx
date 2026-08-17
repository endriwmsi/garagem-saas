import { useEffect, useRef, useState } from "react";
import { cn } from "#/shared/lib/utils";

export type AdBannerItem = {
	id: string;
	desktopImageUrl: string;
	mobileImageUrl: string;
	alt: string;
	href?: string | null;
};

const AUTOPLAY_INTERVAL_MS = 6000;

function AdBannerSlide({ banner }: { banner: AdBannerItem }) {
	const image = (
		<picture>
			<source media="(min-width: 640px)" srcSet={banner.desktopImageUrl} />
			<img
				src={banner.mobileImageUrl}
				alt={banner.alt}
				className="h-full w-full object-cover"
				loading="lazy"
			/>
		</picture>
	);

	if (!banner.href) return image;

	return (
		<a
			href={banner.href}
			target="_blank"
			rel="noopener noreferrer"
			className="block h-full w-full"
		>
			{image}
		</a>
	);
}

export function AdBanner({
	banners,
	className,
}: {
	banners: AdBannerItem[];
	className?: string;
}) {
	const scrollRef = useRef<HTMLDivElement>(null);
	const scrollEndTimeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);
	const [index, setIndex] = useState(0);
	const [paused, setPaused] = useState(false);

	// Autoplay avança o índice; o efeito de scroll abaixo reage à mudança.
	useEffect(() => {
		if (banners.length < 2 || paused) return;
		const timer = setInterval(() => {
			setIndex((current) => (current + 1) % banners.length);
		}, AUTOPLAY_INTERVAL_MS);
		return () => clearInterval(timer);
	}, [banners.length, paused]);

	useEffect(() => {
		const container = scrollRef.current;
		if (!container) return;
		container.scrollTo({
			left: index * container.clientWidth,
			behavior: "smooth",
		});
	}, [index]);

	// Só lê a posição final do scroll (debounce), nunca no meio da animação —
	// ler a posição intermediária durante o `scrollTo` suave acima faz o
	// índice oscilar e cancelar a própria animação em andamento (banner "trava"
	// perto do primeiro card).
	function handleScroll() {
		if (scrollEndTimeoutRef.current) clearTimeout(scrollEndTimeoutRef.current);
		scrollEndTimeoutRef.current = setTimeout(() => {
			const container = scrollRef.current;
			if (!container || container.clientWidth === 0) return;
			const nextIndex = Math.round(
				container.scrollLeft / container.clientWidth,
			);
			setIndex((current) => (current === nextIndex ? current : nextIndex));
		}, 120);
	}

	useEffect(() => {
		return () => {
			if (scrollEndTimeoutRef.current)
				clearTimeout(scrollEndTimeoutRef.current);
		};
	}, []);

	if (banners.length === 0) return null;

	if (banners.length === 1) {
		return (
			<div className={cn("overflow-hidden rounded-xl border", className)}>
				<AdBannerSlide banner={banners[0]} />
			</div>
		);
	}

	return (
		// biome-ignore lint/a11y/noStaticElementInteractions: só pausa o autoplay no hover, navegação real é pelos dots abaixo
		<div
			className={cn("relative overflow-hidden rounded-xl border", className)}
			onMouseEnter={() => setPaused(true)}
			onMouseLeave={() => setPaused(false)}
		>
			<div
				ref={scrollRef}
				onScroll={handleScroll}
				className="no-scrollbar flex h-40 snap-x snap-mandatory overflow-x-auto scroll-smooth"
			>
				{banners.map((banner) => (
					<div key={banner.id} className="h-40 w-full shrink-0 snap-center">
						<AdBannerSlide banner={banner} />
					</div>
				))}
			</div>

			<div className="absolute right-3 bottom-2 flex gap-1.5">
				{banners.map((banner, i) => (
					<button
						key={banner.id}
						type="button"
						aria-label={`Ir para o banner ${i + 1}`}
						onClick={() => setIndex(i)}
						className={cn(
							"size-1.5 rounded-full bg-white/50 transition-all",
							i === index && "w-4 bg-white",
						)}
					/>
				))}
			</div>
		</div>
	);
}
