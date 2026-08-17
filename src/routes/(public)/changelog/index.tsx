import { createFileRoute, Link } from "@tanstack/react-router";
import { usePublishedChangelogs } from "#/domain/changelog/hooks/use-changelog";

export const Route = createFileRoute("/(public)/changelog/")({
	head: () => ({
		meta: [
			{ title: "Novidades — Abyo" },
			{
				name: "description",
				content: "Atualizações e melhorias da plataforma.",
			},
		],
	}),
	component: ChangelogPublicPage,
});

function ChangelogPublicPage() {
	const changelogsQuery = usePublishedChangelogs();

	return (
		<div className="mx-auto max-w-2xl space-y-8 p-8">
			<div className="space-y-1">
				<h1 className="text-2xl font-semibold">Novidades</h1>
				<p className="text-muted-foreground">
					Atualizações e melhorias da plataforma.
				</p>
			</div>

			<nav className="flex gap-4 text-sm text-muted-foreground">
				<Link to="/consulta-publica" className="hover:underline">
					Consulta pública
				</Link>
				<Link to="/feedback" className="hover:underline">
					Feedback
				</Link>
			</nav>

			<div className="space-y-6">
				{changelogsQuery.data?.map((entry) => (
					<article key={entry.id} className="space-y-1 border-b pb-6">
						<h2 className="text-lg font-medium">{entry.title}</h2>
						{entry.publishedAt && (
							<p className="text-xs text-muted-foreground">
								{entry.publishedAt.toLocaleDateString("pt-BR")}
							</p>
						)}
						{entry.summary && (
							<p className="text-sm text-muted-foreground">{entry.summary}</p>
						)}
						<p className="whitespace-pre-wrap text-sm">{entry.content}</p>
					</article>
				))}
				{changelogsQuery.data?.length === 0 && (
					<p className="text-center text-sm text-muted-foreground">
						Nenhuma novidade publicada ainda.
					</p>
				)}
			</div>
		</div>
	);
}
