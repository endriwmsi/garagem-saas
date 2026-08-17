import { Link } from "@tanstack/react-router";
import {
	useChangelogStatus,
	useMarkChangelogSeen,
} from "../hooks/use-changelog";

// "Tem changelog novo?" (seção 9.3) — o publishedAt mais recente vem do
// cache no Workers KV (getChangelogStatus), não de um SELECT MAX a cada
// carregamento. O indicador some ao abrir o changelog.
export function ChangelogIndicator() {
	const statusQuery = useChangelogStatus();
	const markSeen = useMarkChangelogSeen();

	return (
		<Link
			to="/changelog"
			className="relative text-sm hover:underline"
			onClick={() => {
				if (statusQuery.data?.hasNew) markSeen.mutate();
			}}
		>
			Novidades
			{statusQuery.data?.hasNew && (
				<span className="-right-2 -top-1 absolute size-2 rounded-full bg-destructive" />
			)}
		</Link>
	);
}
