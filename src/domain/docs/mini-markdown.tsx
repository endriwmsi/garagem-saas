import type { ReactNode } from "react";

/**
 * Renderizador de Markdown mínimo, suficiente para o texto controlado de
 * `conteudo-guia.ts` (títulos, parágrafos, listas com um nível de aninhamento,
 * `negrito`, `código` e linha divisória). Não é um parser genérico.
 */

function renderInline(text: string): ReactNode[] {
	const nodes: ReactNode[] = [];
	// Divide mantendo os delimitadores **negrito** e `código`.
	const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
	parts.forEach((part, i) => {
		if (!part) return;
		// Conteúdo estático e nunca reordenado: índice como key é seguro aqui.
		if (part.startsWith("**") && part.endsWith("**")) {
			// biome-ignore lint/suspicious/noArrayIndexKey: texto estático
			nodes.push(<strong key={i}>{part.slice(2, -2)}</strong>);
		} else if (part.startsWith("`") && part.endsWith("`")) {
			nodes.push(
				<code
					// biome-ignore lint/suspicious/noArrayIndexKey: texto estático
					key={i}
					className="rounded bg-muted px-1 py-0.5 text-[0.85em] font-mono"
				>
					{part.slice(1, -1)}
				</code>,
			);
		} else {
			nodes.push(part);
		}
	});
	return nodes;
}

type ListItem = { text: string; children: string[] };

export function renderMarkdown(md: string): ReactNode {
	const lines = md.replace(/\r\n/g, "\n").split("\n");
	const blocks: ReactNode[] = [];
	let paragraph: string[] = [];
	let list: { ordered: boolean; items: ListItem[] } | null = null;
	let key = 0;

	function flushParagraph() {
		if (paragraph.length === 0) return;
		blocks.push(
			<p key={key++} className="leading-relaxed">
				{renderInline(paragraph.join(" "))}
			</p>,
		);
		paragraph = [];
	}

	function flushList() {
		if (!list) return;
		const items = list.items.map((item, i) => (
			// biome-ignore lint/suspicious/noArrayIndexKey: lista estática
			<li key={i} className="leading-relaxed">
				{renderInline(item.text)}
				{item.children.length > 0 && (
					<ul className="mt-1 list-disc space-y-1 pl-5">
						{item.children.map((child, j) => (
							// biome-ignore lint/suspicious/noArrayIndexKey: lista estática
							<li key={j}>{renderInline(child)}</li>
						))}
					</ul>
				)}
			</li>
		));
		blocks.push(
			list.ordered ? (
				<ol key={key++} className="list-decimal space-y-2 pl-5">
					{items}
				</ol>
			) : (
				<ul key={key++} className="list-disc space-y-2 pl-5">
					{items}
				</ul>
			),
		);
		list = null;
	}

	for (const rawLine of lines) {
		const line = rawLine.trimEnd();

		if (line.trim() === "") {
			flushParagraph();
			flushList();
			continue;
		}

		if (line.trim() === "---") {
			flushParagraph();
			flushList();
			blocks.push(<hr key={key++} className="my-8 border-border" />);
			continue;
		}

		const heading = line.match(/^(#{1,3})\s+(.*)$/);
		if (heading) {
			flushParagraph();
			flushList();
			const level = heading[1].length;
			const content = heading[2];
			if (level === 1) {
				blocks.push(
					<h1 key={key++} className="text-2xl font-semibold tracking-tight">
						{content}
					</h1>,
				);
			} else if (level === 2) {
				blocks.push(
					<h2
						key={key++}
						className="mt-10 border-b pb-1 text-xl font-semibold tracking-tight"
					>
						{content}
					</h2>,
				);
			} else {
				blocks.push(
					<h3 key={key++} className="mt-6 text-lg font-semibold">
						{content}
					</h3>,
				);
			}
			continue;
		}

		// Item de lista aninhado (sub-bullet indentado).
		const nested = rawLine.match(/^\s{2,}-\s+(.*)$/);
		if (nested && list && list.items.length > 0) {
			list.items[list.items.length - 1].children.push(nested[1]);
			continue;
		}

		const ordered = line.match(/^\s*\d+\.\s+(.*)$/);
		const unordered = line.match(/^\s*-\s+(.*)$/);
		if (ordered || unordered) {
			flushParagraph();
			const isOrdered = Boolean(ordered);
			const text = (ordered ?? unordered)?.[1] ?? "";
			if (!list || list.ordered !== isOrdered) {
				flushList();
				list = { ordered: isOrdered, items: [] };
			}
			list.items.push({ text, children: [] });
			continue;
		}

		// Continuação de um item de lista (linha indentada sem marcador).
		if (list && /^\s{2,}\S/.test(rawLine) && list.items.length > 0) {
			const last = list.items[list.items.length - 1];
			if (last.children.length > 0) {
				last.children[last.children.length - 1] += ` ${line.trim()}`;
			} else {
				last.text += ` ${line.trim()}`;
			}
			continue;
		}

		flushList();
		paragraph.push(line.trim());
	}

	flushParagraph();
	flushList();

	return <div className="space-y-4 text-sm text-foreground">{blocks}</div>;
}
