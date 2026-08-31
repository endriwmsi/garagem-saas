import { createFileRoute } from "@tanstack/react-router";
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { GUIA_MARKDOWN } from "#/domain/docs/conteudo-guia";
import { Button } from "#/shared/components/ui/button";

export const Route = createFileRoute("/(public)/docs/raw/")({
	head: () => ({
		meta: [
			{ title: "Guia de uso (texto puro) — Garagem SaaS" },
			{ name: "robots", content: "noindex" },
		],
	}),
	component: DocsRawPage,
});

function DocsRawPage() {
	const [copied, setCopied] = useState(false);

	async function copy() {
		try {
			await navigator.clipboard.writeText(GUIA_MARKDOWN);
			setCopied(true);
			setTimeout(() => setCopied(false), 2000);
		} catch {
			setCopied(false);
		}
	}

	return (
		<div className="mx-auto max-w-3xl px-6 py-10">
			<div className="mb-4 flex items-center justify-between gap-4">
				<p className="text-sm text-muted-foreground">
					Copie o texto abaixo e cole nas instruções da sua ferramenta de IA.
				</p>
				<Button size="sm" variant="outline" onClick={copy}>
					{copied ? <Check /> : <Copy />}
					{copied ? "Copiado" : "Copiar tudo"}
				</Button>
			</div>
			<pre className="overflow-x-auto whitespace-pre-wrap rounded-md border bg-muted/40 p-4 text-xs leading-relaxed">
				{GUIA_MARKDOWN}
			</pre>
		</div>
	);
}
