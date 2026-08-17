import {
	createFileRoute,
	Outlet,
	redirect,
	useRouterState,
} from "@tanstack/react-router";
import { motion } from "framer-motion";
import { getSession } from "#/core/auth/get-session";
import { SubscriptionAccessOverlay } from "#/domain/assinaturas/components/subscription-access-overlay";
import { getMySubscriptionAccess } from "#/domain/assinaturas/server/get-subscription-access";
import { PwaOnboardingModal } from "#/domain/onboarding/components/pwa-onboarding-modal";
import { useRegisterServiceWorker } from "#/domain/push/hooks/use-push-subscription";
import { AppSidebar } from "#/shared/components/layout/app-sidebar";
import { MobileDock } from "#/shared/components/layout/mobile-dock";
import { SiteHeader } from "#/shared/components/layout/site-header";
import { SidebarInset, SidebarProvider } from "#/shared/components/ui/sidebar";
import { cn } from "#/shared/lib/utils";

// Guarda de sessão do layout autenticado (seção 2) — isso aqui só cobre
// "está logado?" + "assinatura em dia?" (só members têm assinatura; seats
// passam direto). Falta de permissão/licença é tratada rota a rota (redirect
// simples pra `/dashboard`), não aqui.
//
// Assinatura vencida NÃO redireciona mais pra fora do layout — o member
// precisa continuar alcançando `/configuracoes` pra renovar. Em vez disso o
// `beforeLoad` carrega o acesso e o layout desenha um blur sobre o conteúdo
// (exceto em `/configuracoes`) com a mensagem de bloqueio.
export const Route = createFileRoute("/(dashboard)")({
	beforeLoad: async ({ location }) => {
		const session = await getSession();

		if (!session) {
			throw redirect({
				to: "/login",
				search: { redirect: location.href },
			});
		}

		const subscriptionAccess =
			session.user.accountType === "member"
				? await getMySubscriptionAccess()
				: null;

		return { user: session.user, subscriptionAccess };
	},
	component: DashboardLayout,
});

function DashboardLayout() {
	const { user, subscriptionAccess } = Route.useRouteContext();
	const pathname = useRouterState({ select: (s) => s.location.pathname });

	useRegisterServiceWorker();

	const isSettingsPage = pathname.startsWith("/configuracoes");
	const isBlocked =
		subscriptionAccess !== null &&
		!subscriptionAccess.allowed &&
		!isSettingsPage;

	return (
		<SidebarProvider>
			<AppSidebar user={user} />
			<SidebarInset>
				<motion.div
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					transition={{ duration: 0.8, ease: "easeInOut" }}
				>
					<SiteHeader user={user} />

					<div className="relative flex-1 overflow-hidden pb-28 md:pb-0">
						<motion.div
							initial={{ opacity: 0, y: 10 }}
							animate={{ opacity: 1, y: 0 }}
							transition={{ duration: 0.3, ease: "easeInOut" }}
							className="h-full overflow-auto"
						>
							<div
								className={cn(
									"@container/main flex flex-1 flex-col gap-2 h-full",
									isBlocked && "pointer-events-none blur-sm select-none",
								)}
								inert={isBlocked || undefined}
							>
								<div className="flex flex-col">
									<Outlet />
								</div>
							</div>
						</motion.div>

						{isBlocked && (
							<SubscriptionAccessOverlay
								subscription={subscriptionAccess?.subscription ?? null}
							/>
						)}
					</div>
				</motion.div>
			</SidebarInset>

			<MobileDock />
			<PwaOnboardingModal userId={user.id} />
		</SidebarProvider>
	);
}
