import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Clock, Eye, EyeOff } from "lucide-react";
import {
	applyDocumentMask,
	getGreeting,
	maskDocumentSensitive,
} from "#/domain/consulta-publica/lib/consulta";
import { Badge } from "#/shared/components/ui/badge";
import { cn } from "#/shared/lib/utils";

export function GreetingBanner({
	nome,
	documento,
	total,
	searchedAt,
	revealed,
	onToggleRevealed,
}: {
	nome: string | null;
	documento: string;
	total: number;
	searchedAt: Date;
	revealed: boolean;
	onToggleRevealed: () => void;
}) {
	const { greeting, emoji, gradient, border, textColor, subColor } =
		getGreeting();
	const firstName = nome?.trim().split(/\s+/)[0];
	const documentoDisplay = revealed
		? applyDocumentMask(documento)
		: maskDocumentSensitive(documento);

	return (
		<div
			className={`w-full animate-in rounded-3xl border bg-linear-to-br fade-in slide-in-from-bottom-2 p-6 shadow-lg backdrop-blur-sm duration-500 sm:p-7 ${gradient} ${border}`}
		>
			<div className="flex items-start gap-4">
				<span className="mt-1 text-3xl leading-none" aria-hidden>
					{emoji}
				</span>
				<div className="min-w-0 flex-1 space-y-2">
					<p
						className={`text-lg leading-snug font-bold sm:text-xl ${textColor}`}
					>
						{firstName ? (
							<>
								{greeting},{" "}
								<span className={cn(!revealed && "blur-sm select-none")}>
									{firstName}
								</span>
								!
							</>
						) : (
							`${greeting}!`
						)}
					</p>
					<p className={`text-sm ${subColor}`}>
						Acompanhe o status do seu processo de limpeza de nome.
					</p>
					<div className="mt-4 flex flex-wrap items-center gap-3">
						<Badge
							variant="outline"
							className="border-current/30 bg-white/70 px-3 py-1.5 font-mono text-xs font-semibold shadow-sm dark:bg-slate-950/70"
						>
							<span className={cn(!revealed && "blur-sm select-none")}>
								{documentoDisplay}
							</span>
						</Badge>
						<button
							type="button"
							onClick={onToggleRevealed}
							className={`inline-flex items-center gap-1.5 rounded-full border border-current/30 bg-white/70 px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-white dark:bg-slate-950/70 dark:hover:bg-slate-950 ${subColor}`}
						>
							{revealed ? (
								<EyeOff className="h-3.5 w-3.5" />
							) : (
								<Eye className="h-3.5 w-3.5" />
							)}
							{revealed ? "Ocultar" : "Mostrar"}
						</button>
						<span className={`text-xs font-medium ${subColor}`}>
							{total === 1
								? "1 processo encontrado"
								: `${total} processos encontrados`}
						</span>
					</div>
					<p className={`flex items-center gap-1.5 text-xs ${subColor}`}>
						<Clock className="h-3 w-3 shrink-0" />
						Consulta realizada em{" "}
						{format(searchedAt, "dd/MM/yyyy 'às' HH:mm:ss", { locale: ptBR })}
					</p>
				</div>
			</div>
		</div>
	);
}
