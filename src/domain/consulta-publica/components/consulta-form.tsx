import { AlertCircle, Loader2, Search } from "lucide-react";
import { useState } from "react";
import { useConsultaPublica } from "#/domain/consulta-publica/hooks/use-consulta";
import {
	applyDocumentMask,
	maskDocumentSensitive,
} from "#/domain/consulta-publica/lib/consulta";
import type { ConsultaResultItem } from "#/domain/consulta-publica/types/consulta";
import { Button } from "#/shared/components/ui/button";
import { Input } from "#/shared/components/ui/input";
import { cn } from "#/shared/lib/utils";
import { EmptyState } from "./empty-state";
import { ResultsSection } from "./results-section";

export function ConsultaForm() {
	const consulta = useConsultaPublica();
	const [inputValue, setInputValue] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [result, setResult] = useState<ConsultaResultItem[] | null>(null);
	const [lastSearched, setLastSearched] = useState("");
	const [searchedAt, setSearchedAt] = useState<Date | null>(null);
	const [revealed, setRevealed] = useState(false);

	const isConsulted = result !== null && searchedAt !== null;

	function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
		const masked = applyDocumentMask(e.target.value);
		setInputValue(masked);
		if (result !== null) setResult(null);
		if (error) setError(null);
	}

	function handleNewSearch() {
		setInputValue("");
		setResult(null);
		setSearchedAt(null);
		setError(null);
		setRevealed(false);
	}

	async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault();

		const raw = inputValue.replace(/\D/g, "");
		if (!raw) {
			setError("Por favor, informe um CPF ou CNPJ.");
			return;
		}
		if (raw.length !== 11 && raw.length !== 14) {
			setError(
				raw.length < 11
					? "CPF deve ter 11 dígitos."
					: raw.length < 14
						? "CNPJ deve ter 14 dígitos."
						: "Documento inválido.",
			);
			return;
		}

		setError(null);
		setResult(null);
		setRevealed(false);
		setLastSearched(inputValue);

		try {
			const data = await consulta.mutateAsync(raw);
			setResult(data);
			setSearchedAt(new Date());
		} catch {
			setError("Erro inesperado. Tente novamente.");
		}
	}

	const rawDigits = inputValue.replace(/\D/g, "");
	const isValidLength = rawDigits.length === 11 || rawDigits.length === 14;
	const isLoading = consulta.isPending;

	return (
		<div className="flex w-full flex-col items-center gap-6">
			<form
				onSubmit={handleSubmit}
				className="flex w-full flex-col gap-3 sm:flex-row sm:gap-2"
			>
				<div className="relative flex-1">
					<Input
						value={
							isConsulted ? maskDocumentSensitive(lastSearched) : inputValue
						}
						onChange={handleInputChange}
						onFocus={() => {
							if (isConsulted) handleNewSearch();
						}}
						readOnly={isConsulted}
						placeholder="Digite seu CPF ou CNPJ"
						title={
							isConsulted ? "Clique para fazer uma nova consulta" : undefined
						}
						className={cn(
							"h-12 w-full rounded-xl border border-slate-200/60 bg-linear-to-br from-slate-50 to-slate-100 px-5 pr-4 font-mono text-base tracking-widest text-slate-900 shadow-sm transition-all duration-200 placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-400 focus:border-emerald-400 focus:shadow-md focus:shadow-emerald-200/30 dark:border-slate-700 dark:from-slate-900 dark:to-slate-800/50 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-emerald-500 dark:focus:shadow-emerald-900/20",
							isConsulted && "cursor-pointer",
						)}
						inputMode="numeric"
						autoComplete="off"
						maxLength={18}
						disabled={isLoading}
						aria-label="CPF ou CNPJ"
					/>
				</div>
				<Button
					type="submit"
					disabled={isLoading || !isValidLength}
					className="h-12 gap-2 rounded-xl bg-linear-to-r from-emerald-600 to-emerald-600 px-8 text-sm font-semibold text-white shadow-lg shadow-emerald-500/30 transition-all duration-200 hover:from-emerald-700 hover:to-emerald-700 hover:shadow-xl hover:shadow-emerald-500/40 disabled:cursor-not-allowed disabled:opacity-50 dark:shadow-emerald-900/30 dark:hover:from-emerald-500 dark:hover:to-emerald-500 dark:hover:shadow-emerald-900/40"
				>
					{isLoading ? (
						<>
							<Loader2 className="h-4 w-4 animate-spin" />
							Consultando…
						</>
					) : (
						<>
							<Search className="h-4 w-4" />
							Consultar
						</>
					)}
				</Button>
			</form>

			{isLoading && (
				<div className="flex w-full animate-in flex-col gap-4 fade-in duration-300">
					<div className="h-32 w-full animate-pulse rounded-2xl bg-linear-to-r from-slate-100 to-slate-50 dark:from-slate-800/80 dark:to-slate-800/40" />
					<div className="h-56 w-full animate-pulse rounded-2xl bg-linear-to-r from-slate-100 to-slate-50 dark:from-slate-800/80 dark:to-slate-800/40" />
				</div>
			)}

			{error && (
				<div className="flex w-full animate-in items-start gap-3 rounded-2xl border border-red-200/60 bg-linear-to-br from-red-50 to-red-50/50 px-5 py-4 text-sm text-red-700 shadow-lg shadow-red-200/20 backdrop-blur-sm fade-in slide-in-from-bottom-2 duration-300 dark:border-red-900/50 dark:from-red-950/40 dark:to-red-900/20 dark:text-red-400 dark:shadow-none">
					<AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
					<span className="font-medium">{error}</span>
				</div>
			)}

			{!isLoading && result && result.length === 0 && searchedAt && (
				<EmptyState documento={lastSearched} searchedAt={searchedAt} />
			)}

			{!isLoading && result && result.length > 0 && searchedAt && (
				<ResultsSection
					data={result}
					documento={lastSearched}
					searchedAt={searchedAt}
					revealed={revealed}
					onToggleRevealed={() => setRevealed((prev) => !prev)}
				/>
			)}
		</div>
	);
}
