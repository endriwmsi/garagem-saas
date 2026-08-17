import type * as React from "react";

interface PageHeaderProps {
	title: string;
	description?: string;
	actions?: React.ReactNode;
}

// Título padronizado de página — mesmo tamanho/peso e mesma posição das
// ações (topo direito) em todas as rotas do dashboard.
export function PageHeader({ title, description, actions }: PageHeaderProps) {
	return (
		<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
			<div className="space-y-1">
				<h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
				{description && (
					<p className="text-sm text-muted-foreground">{description}</p>
				)}
			</div>
			{actions && (
				<div className="flex flex-wrap items-center gap-2">{actions}</div>
			)}
		</div>
	);
}
