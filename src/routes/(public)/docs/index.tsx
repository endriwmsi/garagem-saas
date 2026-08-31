import { createFileRoute, Link } from "@tanstack/react-router";
import { FileText } from "lucide-react";
import { GUIA_MARKDOWN } from "#/domain/docs/conteudo-guia";
import { renderMarkdown } from "#/domain/docs/mini-markdown";
import { buttonVariants } from "#/shared/components/ui/button";

export const Route = createFileRoute("/(public)/docs/")({
	head: () => ({
		meta: [
			{ title: "Guia de uso — Garagem SaaS" },
			{
				name: "description",
				content:
					"Como a oficina usa o Garagem SaaS no dia a dia: ordens de serviço, peças, painel de mecânicos e mensagens automáticas.",
			},
		],
	}),
	component: DocsPage,
});

function DocsPage() {
	return (
		<div className="mx-auto max-w-3xl px-6 py-12">
			<div className="mb-8 flex flex-col gap-4 border-b pb-8 sm:flex-row sm:items-center sm:justify-between">
				<div className="space-y-1">
					<p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
						Documentação
					</p>
					<h1 className="text-2xl font-semibold tracking-tight">
						Guia de uso da oficina
					</h1>
				</div>
				<Link
					to="/docs/raw"
					target="_blank"
					rel="noopener noreferrer"
					className={buttonVariants({ variant: "outline", size: "sm" })}
				>
					<FileText />
					Abrir versão para copiar
				</Link>
			</div>

			<p className="mb-8 text-sm text-muted-foreground">
				Precisa colar este guia em uma ferramenta de IA (ChatGPT, Claude etc.)?
				Use o botão acima — ele abre o texto puro, pronto para copiar.
			</p>

			<article>{renderMarkdown(GUIA_MARKDOWN)}</article>
		</div>
	);
}
