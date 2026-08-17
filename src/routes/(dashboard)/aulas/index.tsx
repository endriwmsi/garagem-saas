import { createFileRoute } from "@tanstack/react-router";
import { AulaCard } from "#/domain/aulas/components/aula-card";
import { useActiveAulas } from "#/domain/aulas/hooks/use-aulas";
import { PageContainer } from "#/shared/components/layout/page-container";
import { PageHeader } from "#/shared/components/layout/page-header";

export const Route = createFileRoute("/(dashboard)/aulas/")({
	head: () => ({
		meta: [
			{ title: "Aulas — Abyo" },
			{
				name: "description",
				content: "Vídeos com instruções de uso da plataforma.",
			},
		],
	}),
	component: AulasPage,
});

function AulasPage() {
	const aulasQuery = useActiveAulas();
	const aulas = aulasQuery.data ?? [];

	return (
		<PageContainer>
			<PageHeader
				title="Aulas"
				description="Vídeos com instruções de uso da plataforma."
			/>

			{aulas.length === 0 ? (
				<p className="text-sm text-muted-foreground">
					Nenhum vídeo disponível no momento.
				</p>
			) : (
				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
					{aulas.map((aula) => (
						<AulaCard
							key={aula.id}
							title={aula.title}
							youtubeUrl={aula.youtubeUrl}
						/>
					))}
				</div>
			)}
		</PageContainer>
	);
}
