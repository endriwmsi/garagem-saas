import { createFileRoute, Link } from "@tanstack/react-router";
import { Lock, ShieldCheck } from "lucide-react";
import { ConsultaForm } from "#/domain/consulta-publica/components/consulta-form";
import { Logo } from "#/shared/components/layout/logo";

export const Route = createFileRoute("/(public)/consulta-publica/")({
	head: () => ({
		meta: [
			{ title: "Consulta pública — Abyo" },
			{
				name: "description",
				content:
					"Consulte o status de baixa do seu nome nos órgãos de proteção ao crédito. Informe seu CPF ou CNPJ para verificar o andamento do processo.",
			},
		],
	}),
	component: ConsultaPublicaPage,
});

function ConsultaPublicaPage() {
	return (
		<main className="relative min-h-screen w-full overflow-hidden bg-linear-to-br from-emerald-50 via-emerald-50 to-emerald-50 dark:from-emerald-950 dark:via-slate-900 dark:to-emerald-950">
			<div className="pointer-events-none absolute inset-0 overflow-hidden">
				<div className="absolute -top-40 -right-40 h-80 w-80 rounded-full bg-emerald-200/20 blur-3xl dark:bg-emerald-800/10" />
				<div className="absolute -bottom-32 -left-40 h-72 w-72 rounded-full bg-emerald-200/20 blur-3xl dark:bg-emerald-800/10" />
				<div className="absolute top-1/2 left-1/2 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-200/10 blur-3xl dark:bg-cyan-800/10" />
			</div>

			<div className="relative z-10 flex min-h-screen w-full flex-col items-center justify-center px-4 py-8 sm:py-12 lg:py-16">
				<div className="w-full max-w-2xl space-y-10 sm:space-y-12">
					<header className="flex animate-in justify-center fade-in pt-4 slide-in-from-top-4 duration-700 sm:pt-8">
						<div className="inline-flex items-center gap-2 rounded-full border border-transparent bg-white px-4 py-2 shadow-lg shadow-black/5 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/20">
							<div className="h-1.5 w-1.5 rounded-full bg-linear-to-r from-emerald-600 to-emerald-600 dark:from-emerald-500 dark:to-emerald-500" />
							<Logo className="h-6 w-auto" />
						</div>
					</header>

					<div className="animate-in space-y-6 fade-in slide-in-from-top-8 text-center delay-100 duration-700">
						<div className="inline-flex items-center gap-2 rounded-full border border-emerald-200/50 bg-linear-to-r from-emerald-50 to-cyan-50 px-4 py-2 shadow-md shadow-emerald-200/20 backdrop-blur-sm dark:border-emerald-800/50 dark:from-emerald-900/40 dark:to-cyan-900/40 dark:shadow-none">
							<ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
							<span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
								Consulta gratuita e segura
							</span>
						</div>

						<div className="mb-6 space-y-8">
							<h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
								<span className="block text-slate-900 dark:text-slate-100">
									Consulte o status do seu{" "}
									<span className="bg-linear-to-r from-emerald-600 to-emerald-600 bg-clip-text text-transparent dark:from-emerald-400 dark:to-emerald-400">
										processo!
									</span>
								</span>
							</h1>

							<p className="mx-auto max-w-md text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-400">
								Informe seu CPF ou CNPJ para verificar o status das baixas nos
								órgãos de proteção ao crédito.
							</p>
						</div>
					</div>

					<div className="animate-in fade-in slide-in-from-bottom-8 delay-200 duration-700">
						<div className="group relative rounded-3xl border border-white/60 bg-linear-to-b from-white/95 to-white/80 p-8 shadow-2xl shadow-emerald-200/20 backdrop-blur-xl transition-all duration-300 hover:border-white/80 hover:shadow-2xl hover:shadow-emerald-300/30 sm:p-10 dark:border-slate-800 dark:from-emerald-900/95 dark:to-slate-900/80 dark:shadow-black/40 dark:hover:border-slate-700 dark:hover:shadow-black/60">
							<div className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-emerald-600/5 to-emerald-600/5 opacity-0 transition-opacity duration-300 group-hover:opacity-100 dark:from-emerald-400/5 dark:to-emerald-400/5" />
							<div className="relative">
								<ConsultaForm />
							</div>
						</div>
					</div>

					<div className="mt-4 animate-in space-y-3 fade-in text-center delay-300 duration-700">
						<div className="inline-flex flex-col gap-2 rounded-full border border-white/60 bg-white/40 px-5 py-3 shadow-lg shadow-black/5 backdrop-blur-sm dark:border-slate-800/60 dark:bg-slate-900/40 dark:shadow-none">
							<div className="flex items-center justify-center gap-2">
								<Lock className="h-3.5 w-3.5 shrink-0 text-slate-600 dark:text-slate-400" />
								<span className="text-xs font-medium text-slate-700 dark:text-slate-300">
									Seus dados são tratados com segurança e privacidade.
								</span>
							</div>
							<span className="text-xs text-slate-600/80 dark:text-slate-500">
								Em caso de dúvidas, entre em contato com o responsável pelo seu
								processo.
							</span>
						</div>

						<nav className="flex justify-center gap-4 pt-1 text-sm text-muted-foreground">
							<Link to="/changelog" className="hover:underline">
								Novidades
							</Link>
							<Link to="/feedback" className="hover:underline">
								Feedback
							</Link>
						</nav>
					</div>
				</div>
			</div>
		</main>
	);
}
