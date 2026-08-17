import { createFileRoute, Link } from "@tanstack/react-router";
import { FeedbackForm } from "#/domain/feedback/components/feedback-form";

export const Route = createFileRoute("/(public)/feedback/")({
	head: () => ({
		meta: [
			{ title: "Feedback — Abyo" },
			{
				name: "description",
				content: "Envie sugestões, problemas ou elogios sobre a plataforma.",
			},
		],
	}),
	component: FeedbackPage,
});

function FeedbackPage() {
	return (
		<div className="mx-auto max-w-lg space-y-6 p-8">
			<div className="space-y-1 text-center">
				<h1 className="text-2xl font-semibold">Feedback</h1>
				<p className="text-muted-foreground">
					Sugestões, problemas ou elogios — sua opinião ajuda a melhorar a
					plataforma.
				</p>
			</div>

			<FeedbackForm />

			<nav className="flex justify-center gap-4 text-sm text-muted-foreground">
				<Link to="/consulta-publica" className="hover:underline">
					Consulta pública
				</Link>
				<Link to="/changelog" className="hover:underline">
					Novidades
				</Link>
			</nav>
		</div>
	);
}
