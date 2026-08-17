import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Clock, FileSearch } from "lucide-react";

export function EmptyState({
	documento,
	searchedAt,
}: {
	documento: string;
	searchedAt: Date;
}) {
	return (
		<div className="flex w-full animate-in flex-col items-center gap-4 rounded-2xl border border-amber-200/50 bg-linear-to-br from-amber-50 to-yellow-50/50 px-6 py-12 text-center fade-in shadow-lg shadow-amber-200/20 slide-in-from-bottom-3 duration-500 dark:border-amber-900/50 dark:from-amber-950/40 dark:to-yellow-950/20 dark:shadow-none">
			<div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-linear-to-br from-amber-100 to-yellow-100 shadow-md dark:from-amber-900/40 dark:to-yellow-900/40 dark:shadow-black/20">
				<FileSearch className="h-8 w-8 text-amber-600 dark:text-amber-500" />
			</div>
			<div className="space-y-2">
				<p className="text-lg font-semibold text-amber-900 dark:text-amber-300">
					Nenhum processo encontrado
				</p>
				<p className="text-sm text-amber-800/80 dark:text-amber-400/80">
					Não encontramos nenhum processo vinculado ao documento{" "}
					<span className="rounded-md bg-white/60 px-2 py-1 font-mono font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-300">
						{documento}
					</span>
					.
				</p>
				<p className="pt-1 text-xs text-amber-700/70 dark:text-amber-500/70">
					Verifique se o documento está correto ou entre em contato com o
					responsável pelo seu processo.
				</p>
				<p className="flex items-center justify-center gap-1.5 pt-1 text-xs text-amber-700/70 dark:text-amber-500/70">
					<Clock className="h-3 w-3 shrink-0" />
					Consulta realizada em{" "}
					{format(searchedAt, "dd/MM/yyyy 'às' HH:mm:ss", { locale: ptBR })}
				</p>
			</div>
		</div>
	);
}
