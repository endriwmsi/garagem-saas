import type * as React from "react";
import { cn } from "#/shared/lib/utils";

// Padding/margem padrão de toda página do dashboard (seção "consistência de
// UI") — cada rota usa isto no lugar de inventar seu próprio `p-*`/`max-w-*`,
// garantindo a mesma distância da sidebar em todas elas. `configuracoes` é a
// única exceção de propósito (hero de perfil full-bleed).
export function PageContainer({
	children,
	className,
}: {
	children: React.ReactNode;
	className?: string;
}) {
	return (
		<div
			className={cn(
				"mx-auto w-full h-[calc(100vh-64px)] max-w-375 space-y-6 p-4 py-12 sm:p-6 sm:py-12",
				className,
			)}
		>
			{children}
		</div>
	);
}
